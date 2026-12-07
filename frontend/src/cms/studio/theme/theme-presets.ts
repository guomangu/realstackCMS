import type { SiteThemeConfig } from '@/cms/types-base';
export const themePresets: { label: string; mode: SiteThemeConfig['mode']; colors: SiteThemeConfig['colors'] }[] = [
 {label:'Océan Sombre',mode:'dark',colors:{background:'#071B2E',surface:'#12344B',text:'#F1F7FA',border:'#47677D',accent:'#61C8D6'}},
 {label:'Ardoise Mi-sombre',mode:'dim',colors:{background:'#242B35',surface:'#323B48',text:'#F6F8FA',border:'#64748B',accent:'#A5C9CA'}},
 {label:'Papier Clair',mode:'light',colors:{background:'#FCFBF7',surface:'#F0EEE8',text:'#242424',border:'#767676',accent:'#174EA6'}},
 {label:'Néon Créatif',mode:'dark',colors:{background:'#14121F',surface:'#29233A',text:'#FFFDF5',border:'#746A8A',accent:'#F0ABFC'}},
];
