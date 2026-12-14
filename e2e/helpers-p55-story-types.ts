export type P55StoryUser = { id: string; username: string; email: string; jwt: string; siteSlug: string }
export type P55StorySite = { slug: string; id: string; mediaId?: string }
export type P55StoryDemo = {
  suffix: string; main: P55StorySite; foreign: P55StorySite; siteToken?: { id: string; token: string }
  agent?: { id: string; token: string }; viewer?: P55StoryUser; followed?: P55StoryUser
  stranger?: P55StoryUser; foreignUser?: P55StoryUser; stories: { siteSlug: string; id: string }[]
}
