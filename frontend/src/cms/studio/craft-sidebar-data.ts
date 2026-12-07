import { buildPlusGroups } from './plus-menu';
export type CraftLink = {
    label: string;
    route: string;
    hint?: string;
    viewId?: string;
};
export type CraftGroup = {
    title: string;
    items: CraftLink[];
};
export function craftSidebarGroups(slug: string): CraftGroup[] {
    const core: CraftGroup[] = [
        { title: 'Entrées', items: [] }, { title: 'Catégories', items: [{ label: 'Catégories', route: 'taxonomies' }] },
        { title: 'Ressources', items: [{ label: 'Ressources / Assets', route: 'media' }] },
        { title: 'Utilisateurs', items: [{ label: 'Équipe', route: 'team' }, { label: 'Utilisateurs finaux', route: 'end-users' }] },
        { title: 'Modélisation', items: ['entities', 'views', 'cards', 'pages'].map((route, i) => ({ route, label: ['Types de contenu', 'Vues', 'Cartes', 'Pages'][i] })) },
        { title: 'Outils & Extensions', items: [{ label: 'Lanceur rapide', route: 'plus' }, { label: 'API Mapper', route: 'api-mapper' }, { label: 'Visual flows', route: 'flows' }, { label: 'GraphQL Playground', route: 'graphql' }, { label: 'Content Staging', route: 'staging' }] },
        { title: 'Paramètres', items: ['settings', 'domains', 'theme', 'plugins'].map((route, i) => ({ route, label: ['Paramètres', 'Domaines', 'Thème', 'Extensions'][i] })) },
    ];
    for (const group of buildPlusGroups(slug)) {
        core.push({ title: group.title, items: group.items.map(item => ({ label: item.label, route: item.route.replace(`/studio/${slug}/`, ''), hint: item.hint })) });
    }
    return core;
}
