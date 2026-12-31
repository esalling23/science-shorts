import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';

/** Returns an OAuth access token for the Google Cloud APIs. */
export type AccessTokenSource = () => Promise<string>;

const execFileAsync = promisify(execFile);

/** Reads a token from the gcloud application default credentials of this machine. */
export const gcloudAccessToken: AccessTokenSource = async () => {
  const { stdout } = await execFileAsync('gcloud', ['auth', 'application-default', 'print-access-token']);
  return stdout.trim();
};

export interface CloudRunJobTarget {
  project: string;
  region: string;
  job: string;
  jobsBucket: string;
  /** The container that receives the RUN_PREFIX override. */
  containerName: string;
  /** The word that starts error messages, such as "Narration". */
  label: string;
  pollIntervalMs?: number;
  timeoutMs?: number;
}

export interface JobExecution {
  name?: string;
  taskCount?: number;
  succeededCount?: number;
  failedCount?: number;
  logUri?: string;
}

interface Operation {
  name: string;
  done?: boolean;
  error?: { code: number; message: string };
  response?: JobExecution;
}

/** The folder of one execution in the jobs bucket. The date in front makes old runs easy to find. */
export function newRunPrefix(now = new Date()): string {
  return `runs/${now.toISOString().slice(0, 10)}-${randomUUID()}`;
}

/** Runs a Cloud Run job whose tasks read a manifest from the jobs bucket and write their results back to it. */
export class CloudRunJob {
  constructor(
    private readonly target: CloudRunJobTarget,
    private readonly accessToken: AccessTokenSource = gcloudAccessToken,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async upload(object: string, body: string, contentType: string): Promise<void> {
    const bucket = encodeURIComponent(this.target.jobsBucket);
    await this.request(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(object)}`, {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body,
    });
  }

  async download(object: string): Promise<Buffer> {
    const bucket = encodeURIComponent(this.target.jobsBucket);
    const response = await this.request(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(object)}?alt=media`);
    return Buffer.from(await response.arrayBuffer());
  }

  /** Starts one execution with `taskCount` tasks, waits for it, and throws unless every task succeeded. */
  async run(prefix: string, taskCount: number): Promise<JobExecution> {
    const operation = await this.start(prefix, taskCount);
    const execution = (await this.waitFor(operation)).response;
    if (!execution || execution.succeededCount !== taskCount) {
      throw new Error(
        `${this.target.label} job execution ${execution?.name ?? operation.name} did not succeed: ` +
          `${execution?.succeededCount ?? 0} of ${taskCount} tasks succeeded. Logs: ${execution?.logUri ?? 'not reported'}`,
      );
    }
    return execution;
  }

  private async request(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${await this.accessToken()}`);
    // User credentials need a project to bill the API calls to.
    headers.set('x-goog-user-project', this.target.project);
    const response = await this.fetchImpl(url, { ...init, headers });
    if (!response.ok) throw new Error(`Google Cloud request failed: ${response.status} ${init.method ?? 'GET'} ${new URL(url).pathname}: ${await response.text()}`);
    return response;
  }

  private async start(prefix: string, taskCount: number): Promise<Operation> {
    const { project, region, job, containerName } = this.target;
    const response = await this.request(`https://run.googleapis.com/v2/projects/${project}/locations/${region}/jobs/${job}:run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        overrides: { containerOverrides: [{ name: containerName, env: [{ name: 'RUN_PREFIX', value: prefix }] }], taskCount },
      }),
    });
    return (await response.json()) as Operation;
  }

  private async waitFor(operation: Operation): Promise<Operation> {
    const deadline = Date.now() + (this.target.timeoutMs ?? 45 * 60_000);
    let current = operation;
    while (!current.done) {
      if (Date.now() > deadline) throw new Error(`${this.target.label} job operation ${operation.name} did not finish in time.`);
      await new Promise((resolve) => setTimeout(resolve, this.target.pollIntervalMs ?? 10_000));
      current = (await (await this.request(`https://run.googleapis.com/v2/${operation.name}`)).json()) as Operation;
    }
    if (current.error) throw new Error(`${this.target.label} job operation ${operation.name} failed: ${current.error.message}`);
    return current;
  }
}
