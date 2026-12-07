import { FieldLayoutDesigner, type LayoutField } from './field-layout-designer';
export function FieldLayoutTab({ fields, onChange }: {
    fields: LayoutField[];
    onChange: (f: LayoutField[]) => void;
}) { return <FieldLayoutDesigner fields={fields} onChange={onChange}/>; }
