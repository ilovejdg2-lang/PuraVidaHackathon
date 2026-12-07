import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ContributeOption, type ContributeOptionProps } from '../../../home/molecules/ContributeOption';

const meta: Meta<ContributeOptionProps> = {
  title: 'Home/Molecules/ContributeOption',
  component: ContributeOption,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    title: 'Doná fondos',
    body: 'Consultá el monto y revisá el envío con Stellar Testnet y Cavos.',
    href: '/campanas',
    linkLabel: 'Ver un ejemplo de donación',
    surface: 'primary',
    clipSide: 'left',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Fondos: Story = {};

export const Materiales: Story = {
  args: {
    title: 'Aportá materiales',
    body: 'Elegí los recursos solicitados y coordiná un punto de recepción.',
    href: '/campanas',
    linkLabel: 'Ver un ejemplo de aporte',
    surface: 'default',
    clipSide: 'right',
  },
};
