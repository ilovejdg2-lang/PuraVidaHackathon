import { vi } from 'vitest';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { RouteFade } from '../../../platform/molecules/RouteFade';

// RouteFade usa `usePathname` de `next/navigation`. Las stories corren en
// Storybook (sin el router de Next), así que mockeamos el hook para devolver
// una ruta estable.
vi.mock('next/navigation', () => ({
  usePathname: () => '/mapa',
}));

const meta: Meta = {
  title: 'Platform/Molecules/RouteFade',
  component: RouteFade,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    children: 'Contenido de la ruta',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {
  play: async ({ canvas }) => {
    const shell = canvas.getByText('Contenido de la ruta').parentElement;
    expect(shell).toBeTruthy();
    expect(shell!.className).toContain('cora-route-shell');
    // El <style> con el keyframe animado se inyecta en el documento.
    const injected = Array.from(document.querySelectorAll('style')).some(
      (el) => el.textContent?.includes('coraRouteIn-'),
    );
    expect(injected).toBe(true);
  },
};
