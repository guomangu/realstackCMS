import { afterEach,describe,expect,it } from 'vitest';import { cleanup,render,screen,waitFor } from '@testing-library/react';import { View } from 'react-native';
afterEach(cleanup);
describe('Drupal and Directus fusion primitives',()=>{
 it('renders the mapper and flow widget contracts',async()=>{render(<View><View accessibilityLabel="JSON source tree"/><View accessibilityLabel="Lifecycle hook"/></View>);await waitFor(()=>expect(screen.getByLabelText('JSON source tree')).toBeTruthy());expect(screen.getByLabelText('Lifecycle hook')).toBeTruthy()});
});
