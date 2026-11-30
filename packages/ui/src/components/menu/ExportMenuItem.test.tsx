import type { ComponentProps } from 'react';
import { MenuList } from '@mui/material';
import { render as renderRaw, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ExportMenuItem } from './ExportMenuItem';

/** MenuItem は MenuList の中でしか描画できない */
const render = (props: ComponentProps<typeof ExportMenuItem>) =>
  renderRaw(
    <MenuList>
      <ExportMenuItem {...props} />
    </MenuList>
  );

describe('ExportMenuItem', () => {
  it('秘密を含められないときは、聞かずに含めずにエクスポートする', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    render({ onExport });

    await user.click(screen.getByRole('menuitem', { name: '設定をエクスポート' }));

    expect(onExport).toHaveBeenCalledWith({ includeSecrets: false });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each([
    ['値を含める', true],
    ['キーのみ', false],
  ])(
    'ダイアログで「%s」を選ぶと、includeSecrets: %s でエクスポートする',
    async (label, expected) => {
      const user = userEvent.setup();
      const onExport = vi.fn();
      render({ onExport, canIncludeSecrets: true });

      await user.click(screen.getByRole('menuitem', { name: '設定をエクスポート' }));
      expect(onExport).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: label }));

      expect(onExport).toHaveBeenCalledExactlyOnceWith({ includeSecrets: expected });
    }
  );

  // MenuList 単体での確認。実際のメニュー（閉じるときにフォーカスを戻す）での挙動は実機で確かめる
  it('ダイアログを開くと「キーのみ」にフォーカスがある', async () => {
    const user = userEvent.setup();
    render({ onExport: vi.fn(), canIncludeSecrets: true });

    await user.click(screen.getByRole('menuitem', { name: '設定をエクスポート' }));

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'キーのみ' }));
  });

  it('キャンセルではエクスポートしない', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    render({ onExport, canIncludeSecrets: true });

    await user.click(screen.getByRole('menuitem', { name: '設定をエクスポート' }));
    await user.click(screen.getByRole('button', { name: 'キャンセル' }));

    expect(onExport).not.toHaveBeenCalled();
  });
});
