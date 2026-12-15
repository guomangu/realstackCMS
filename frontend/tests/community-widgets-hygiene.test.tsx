import { describe, expect, it } from 'vitest';
import React from 'react';
import { vi } from 'vitest';
vi.mock('react-native',()=>({ View: ({children}: {children: React.ReactNode})=> <div>{children}</div>, TextInput: (props: Record<string, unknown>)=> <input {...props as React.InputHTMLAttributes<HTMLInputElement>}/>, Image: ()=> <img/>, Pressable: ({children}: {children: React.ReactNode})=> <button>{children}</button>, StyleSheet:{create:<T,>(styles: T)=>styles}, Platform:{OS:'web',select:(options: Record<string, unknown>)=>options.web??options.default} }));
vi.mock('expo-router',()=>({ Link: ({children}: {children: React.ReactNode})=> <a>{children}</a> }));
vi.mock('@/components/themed-text',()=>({ ThemedText: ({children}: {children: React.ReactNode})=> <span>{children}</span> }));
vi.mock('@/cms/studio/studio-btn',()=>({ StudioBtn: ({children}: {children: React.ReactNode})=> <button>{children}</button> }));
vi.mock('@/cms/api/client-base',()=>({ cmsGet:vi.fn(), cmsSend:vi.fn(), API_BASE_URL:'' }));
vi.mock('@/cms/api/cms-community-client',()=>({ cmsCommunity:{} }));
vi.mock('@/cms/api/cms-bookmarks-client',()=>({ cmsBookmarks:{} }));
vi.mock('@/cms/studio/forms/form-embed-widget',()=>({ FormEmbedWidget: ()=>null }));
vi.mock('@/cms/renderer/comment-thread-widget',()=>({ CommentThreadWidget: ()=>null }));
vi.mock('@/cms/renderer/wiki-history-widget',()=>({ WikiHistoryWidget: ()=>null }));
vi.mock('@/cms/renderer/notification-feed-widget',()=>({ NotificationFeedWidget: ()=>null }));
vi.mock('@/cms/renderer/theme-mode-switcher',()=>({ ThemeModeSwitcher: ()=>null }));
vi.mock('@/cms/renderer/author-profile-widget',()=>({ AuthorProfileWidget: ()=>null }));
vi.mock('@/cms/renderer/wiki-backlinks-widget',()=>({ WikiBacklinksWidget: ()=>null }));
vi.mock('@/cms/renderer/community-stats-widget',()=>({ CommunityStatsWidget: ()=>null }));
vi.mock('@/cms/renderer/trending-feed-widget',()=>({ TrendingFeedWidget: ()=>null }));
vi.mock('@/cms/renderer/contributors-grid-widget',()=>({ ContributorsGridWidget: ()=>null }));
vi.mock('@/cms/renderer/tag-cloud-widget',()=>({ TagCloudWidget: ()=>null }));
vi.mock('@/cms/renderer/doc-neighbors-widget',()=>({ DocNeighborsWidget: ()=>null }));
vi.mock('@/cms/renderer/activity-feed-widget',()=>({ ActivityFeedWidget: ()=>null }));
vi.mock('@/cms/renderer/breadcrumbs-widget',()=>({ BreadcrumbsWidget: ()=>null }));
vi.mock('@/cms/renderer/bookmark-button-widget',()=>({ BookmarkButtonWidget: ()=>null }));
vi.mock('@/cms/renderer/markdown-export-widget',()=>({ MarkdownExportWidget: ()=>null }));
vi.mock('@/cms/renderer/share-bar-widget',()=>({ ShareBarWidget: ()=>null }));
vi.mock('@/cms/renderer/site-nav-widget',()=>({ SiteNavWidget: ()=>null }));
vi.mock('@/cms/renderer/reading-stats-widget',()=>({ ReadingStatsWidget: ()=>null }));
vi.mock('@/cms/renderer/callout-box-widget',()=>({ CalloutBoxWidget: ()=>null }));
vi.mock('@/cms/renderer/forms-directory-widget',()=>({ FormsDirectoryWidget: ()=>null }));
import { COMMUNITY_WIDGET_CATALOG } from '@/cms/studio/canvas/community-catalog';
import { renderCommunityWidget } from '@/cms/renderer/community-widgets';

describe('community widget renderer coverage', () => {
 it('renders every catalog widget without throwing', () => {
  for (const widget of COMMUNITY_WIDGET_CATALOG) {
   const node = { type: widget.type, props: {} } as never;
   expect(renderCommunityWidget(node, 'demo'), widget.type).not.toBeNull();
  }
 });
});
