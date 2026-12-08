import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IndexSourcesPanel } from '../src/cms/studio/index-sources-panel';
import { IndexInlineRow } from '../src/cms/studio/index-inline-row';
import { FieldLayoutUiElements } from '../src/cms/studio/field-layout-ui-elements';
import { CraftStatusPill } from '../src/cms/studio/craft-status-pill';
afterEach(cleanup);
describe('Craft 6 control panel finish',()=>{
 it('filters entry sources and selects a source',()=>{const choose=vi.fn();render(<IndexSourcesPanel sources={[{uid:'a',label:'Article',kind:'channel'}]} active="" onSelect={choose}/>);expect(screen.getByText(/Toutes les entrées/)).toBeTruthy();fireEvent.click(screen.getByText(/Channels/));fireEvent.click(screen.getByText('Article'));expect(choose).toHaveBeenCalledWith('a');});
 it('saves edited index row data',()=>{const save=vi.fn();render(<IndexInlineRow id="1" slug="post" title="Post" enabled onSave={save}/>);fireEvent.change(screen.getByLabelText('Titre post'),{target:{value:'Updated'}});fireEvent.click(screen.getByText('Enregistrer ligne'));expect(save).toHaveBeenCalledWith('1',expect.objectContaining({title:'Updated'}));});
 it('offers layout elements and card badges',()=>{const add=vi.fn(),badges=vi.fn();render(<FieldLayoutUiElements onAdd={add} onBadges={badges}/>);fireEvent.click(screen.getByText('+ Filet horizontal'));fireEvent.click(screen.getByText('□ Visible sur carte'));expect(add).toHaveBeenCalledWith('Filet horizontal','');expect(badges).toHaveBeenCalledWith(['Visible sur carte']);});
 it('uses a geometric status marker',()=>{render(<CraftStatusPill status="Programmé"/>);expect(screen.getByLabelText('Forme ◆')).toBeTruthy();});
});
