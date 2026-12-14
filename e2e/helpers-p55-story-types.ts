export type P55StoryActor = { id: string; email: string; username: string; jwt: string }
export type P55StorySite = { slug: string; id: string; mediaId: string }
export type P55StoryIds = { own: string; followed: string; stranger: string; foreign: string; expired: string }
export type P55StoryDemo = {
  suffix: string; main: P55StorySite; foreign: P55StorySite
  agent?: { id: string; token: string }
  actors: { viewer: P55StoryActor; followed: P55StoryActor; stranger: P55StoryActor; foreign: P55StoryActor }
  stories: Partial<P55StoryIds>
}
export type P55StoryCleanupTarget = {
  main?: Pick<P55StorySite, 'slug' | 'id'>; foreign?: Pick<P55StorySite, 'slug' | 'id'>
  agent?: { id: string; token: string }
}
