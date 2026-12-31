# The generation jobs. This file is in git, so CI applies the same jobs as a local apply.
# The container names must match the names the pipeline uses: "voice" for narration and "music" for music.
# Each job runs the newest image at <region>-docker.pkg.dev/<project>/<key>/<key>. Set image to pin one digest instead.
generation_jobs = {
  voice = { container_name = "voice" }
  music = { container_name = "music" }
}
