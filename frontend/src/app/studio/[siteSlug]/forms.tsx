import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FormBuilderWorkspace } from '@/cms/studio/forms/form-builder-workspace';
export default function FormsScreen() {
  const slug = useStudioSiteSlug();
  return <ScreenShell title={`Formulaires de /${slug}`}><FormBuilderWorkspace siteSlug={slug} /></ScreenShell>;
}
