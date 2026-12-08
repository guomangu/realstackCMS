import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const api=vi.hoisted(()=>({createEntityType:vi.fn(),listAdminSocialPosts:vi.fn(),listAdminSocialAccounts:vi.fn(),createAdminSocialPost:vi.fn()}));
vi.mock('../src/cms/api/cms-admin-client',()=>({cmsAdmin:{createEntityType:api.createEntityType}}));
vi.mock('../src/cms/api/cms-social-client',()=>({listAdminSocialPosts:api.listAdminSocialPosts,listAdminSocialAccounts:api.listAdminSocialAccounts,createAdminSocialPost:api.createAdminSocialPost}));
vi.mock('expo-router',()=>({useLocalSearchParams:()=>({siteSlug:'siteGu'}),useRouter:()=>({push:vi.fn(),replace:vi.fn(),back:vi.fn()})}));
import { EntityCreateBubble } from '../src/cms/studio/entity-create-bubble';
import SocialScreen from '../src/app/studio/[siteSlug]/social';
afterEach(()=>{cleanup();vi.clearAllMocks()});
describe('siteGu GUI authoring flow',()=>{
 it('creates a normalized entity and refreshes the list',async()=>{api.createEntityType.mockResolvedValue({uid:'social-post'});const created=vi.fn();render(<EntityCreateBubble siteSlug="siteGu" onCreated={created}/>);fireEvent.change(screen.getByLabelText('Identifiant'),{target:{value:'Social Post'}});fireEvent.change(screen.getByLabelText('Nom affiché'),{target:{value:'Publication sociale'}});fireEvent.click(screen.getByText('Créer le type de fiche'));await waitFor(()=>expect(api.createEntityType).toHaveBeenCalledWith('siteGu',expect.objectContaining({uid:'social-post',fields:[],hasGeo:false})));expect(created).toHaveBeenCalled();});
 it('publishes a post to the public Instagram feed',async()=>{api.listAdminSocialPosts.mockResolvedValue({items:[]});api.listAdminSocialAccounts.mockResolvedValue({items:[]});api.createAdminSocialPost.mockResolvedValue({id:'p1'});render(<SocialScreen/>);fireEvent.change(screen.getByLabelText('Identifiant du canal'),{target:{value:'instagram-main'}});fireEvent.change(screen.getByLabelText('Votre publication'),{target:{value:'Bonjour siteGu'}});fireEvent.click(screen.getByText('Publier sur le site'));await waitFor(()=>expect(api.createAdminSocialPost).toHaveBeenCalledWith('siteGu',expect.objectContaining({channelId:'instagram-main',platform:'instagram',status:'published',body:'Bonjour siteGu'})));});
 it('loads prior posts and accounts for the authoring view',async()=>{api.listAdminSocialPosts.mockResolvedValue({items:[{id:'p2',body:'Déjà publié'}]});api.listAdminSocialAccounts.mockResolvedValue({items:[{id:'a1',platform:'instagram'}]});render(<SocialScreen/>);await waitFor(()=>expect(api.listAdminSocialPosts).toHaveBeenCalledWith('siteGu'));expect(api.listAdminSocialAccounts).toHaveBeenCalledWith('siteGu');});
});
