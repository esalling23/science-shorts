import { defineAgent } from './define-agent';

export const researchAgent = await defineAgent({
  id: 'research-agent',
  name: 'Research Agent',
  description: 'Finds verified, surprising facts about a science topic, with sources.',
  model: 'main',
  web: true,
  maxSteps: 20,
});

export const scriptwriterAgent = await defineAgent({
  id: 'scriptwriter-agent',
  name: 'Scriptwriter Agent',
  description: 'Writes narration scripts for short vertical science videos.',
  model: 'main',
});

export const scriptReviewerAgent = await defineAgent({
  id: 'script-reviewer-agent',
  name: 'Script Reviewer Agent',
  description: 'Checks a script for accuracy, length, hook strength and clarity.',
  model: 'main',
});

export const mediaScoutAgent = await defineAgent({
  id: 'media-scout-agent',
  name: 'Media Scout Agent',
  description: 'Turns script beats into stock footage and photo search queries.',
  model: 'fast',
});

export const mediaReviewerAgent = await defineAgent({
  id: 'media-reviewer-agent',
  name: 'Media Reviewer Agent',
  description: 'Looks at each media candidate, classifies the organism it shows, and checks that it fits the beat.',
  model: 'main',
  viewImages: true,
  maxSteps: 25,
});

export const storyboardAgent = await defineAgent({
  id: 'storyboard-agent',
  name: 'Storyboard Agent',
  description: 'Chooses one media candidate per shot and plans timing, motion and captions.',
  model: 'main',
});

export const sceneWriterAgent = await defineAgent({
  id: 'scene-writer-agent',
  name: 'Scene Writer Agent',
  description: 'Writes one animated scene per shot from the run media, stickers, clipart, text and bubbles.',
  model: 'main',
  maxSteps: 25,
});

export const sceneCheckAgent = await defineAgent({
  id: 'scene-check-agent',
  name: 'Scene Check Agent',
  description: 'Looks at frames of each scene preview and reports what a viewer would notice.',
  model: 'main',
  viewImages: true,
});

export const topicStrategistAgent = await defineAgent({
  id: 'topic-strategist-agent',
  name: 'Topic Strategist Agent',
  description: 'Reads channel statistics and comments and suggests the next video topics.',
  model: 'main',
});

export const topicScoutAgent = await defineAgent({
  id: 'topic-scout-agent',
  name: 'Topic Scout Agent',
  description: 'Ranks recent articles and papers by how surprising and how visual their facts are.',
  model: 'main',
});

export const topicVerifierAgent = await defineAgent({
  id: 'topic-verifier-agent',
  name: 'Topic Verifier Agent',
  description: 'Reads the sources of one claim on the web and confirms that the fact is true.',
  model: 'main',
  web: true,
  maxSteps: 20,
});

export const agents = {
  researchAgent,
  scriptwriterAgent,
  scriptReviewerAgent,
  mediaScoutAgent,
  mediaReviewerAgent,
  storyboardAgent,
  sceneWriterAgent,
  sceneCheckAgent,
  topicStrategistAgent,
  topicScoutAgent,
  topicVerifierAgent,
};
