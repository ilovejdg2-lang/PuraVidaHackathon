import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { QrLabel } from '../../../materials/atoms/QrLabel';

const meta: Meta = {
  title: 'Materials/Atoms/QrLabel',
  component: QrLabel,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    text: 'PK-2026-001',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Valido: Story = {
  play: async ({ canvas }) => {
    const img = canvas.getByRole('img');
    expect(img).toBeTruthy();
    expect(img.getAttribute('aria-label')).toBe('Código QR del paquete PK-2026-001');
    // SVG con módulos dibujados (no el fallback).
    expect(img.tagName.toLowerCase()).toBe('svg');
  },
};

export const ErrorFallback: Story = {
  // Ñ queda fuera del alfabeto alfanumérico del QR → qrMatrix lanza → fallback.
  args: { text: 'PK-2026-Ñ' },
  play: async ({ canvas }) => {
    const img = canvas.getByRole('img');
    expect(img.getAttribute('aria-label')).toContain('(escribilo a mano)');
    expect(canvas.getByText(/Escribí a mano/)).toBeTruthy();
  },
};
