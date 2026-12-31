// This file is written by the module generator script. Do not edit it by hand.
import assets from './assets/module.ts'
import captions from './captions/module.ts'
import discovery from './discovery/module.ts'
import music from './music/module.ts'
import narration from './narration/module.ts'
import review from './review/module.ts'
import scenes from './scenes/module.ts'
import stickers from './stickers/module.ts'
import video from './video/module.ts'
import youtube from './youtube/module.ts'

'assets' satisfies InstanceType<typeof assets>['id']
'captions' satisfies InstanceType<typeof captions>['id']
'discovery' satisfies InstanceType<typeof discovery>['id']
'music' satisfies InstanceType<typeof music>['id']
'narration' satisfies InstanceType<typeof narration>['id']
'review' satisfies InstanceType<typeof review>['id']
'scenes' satisfies InstanceType<typeof scenes>['id']
'stickers' satisfies InstanceType<typeof stickers>['id']
'video' satisfies InstanceType<typeof video>['id']
'youtube' satisfies InstanceType<typeof youtube>['id']

export const ALL_MODULES = [assets, captions, discovery, music, narration, review, scenes, stickers, video, youtube]
