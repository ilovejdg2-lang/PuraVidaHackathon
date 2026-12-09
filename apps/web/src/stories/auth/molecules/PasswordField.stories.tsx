import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { PasswordField } from '../../../auth/molecules/PasswordField';

const meta: Meta = {
  title: 'Auth/Molecules/PasswordField',
  component: PasswordField,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  render: (args) => {
    // Hook controlado en un componente real para simular el estado del padre.
    const [value, setValue] = useState('');
    const [shown, setShown] = useState(false);
    return (
      <PasswordField
        label={args.label}
        value={value}
        onChange={setValue}
        shown={shown}
        onToggle={() => setShown((current) => !current)}
      />
    );
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {
  args: { label: 'Contraseña' },
  play: async ({ canvas, step }) => {
    const input = canvas.getByLabelText('Contraseña') as HTMLInputElement;
    await step('El campo inicia como password', () => {
      expect(input.type).toBe('password');
    });

    await step('Escribir valor', async () => {
      await userEvent.type(input, 'secreto123');
      expect(input.value).toBe('secreto123');
    });

    const toggle = canvas.getByRole('button', { name: /Mostrar/ });
    await step('Toggle muestra la contraseña y cambia la label', async () => {
      await userEvent.click(toggle);
      expect(input.type).toBe('text');
      expect(canvas.getByRole('button', { name: /Ocultar/ })).toBeTruthy();
    });

    await step('Toggle vuelve a ocultar', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /Ocultar/ }));
      expect(input.type).toBe('password');
      expect(canvas.getByRole('button', { name: /Mostrar/ })).toBeTruthy();
    });
  },
};
