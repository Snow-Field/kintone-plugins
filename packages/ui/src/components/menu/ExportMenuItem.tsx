import { type FC, useState } from 'react';
import { MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { FileDownload } from '@mui/icons-material';
import { ExportSecretsDialog } from '../feedback/ExportSecretsDialog';

type Props = {
  onExport: (options: { includeSecrets: boolean }) => void;
  /** true なら、秘密の値を含めるかをダイアログで選ばせる。false なら聞かずに含めない */
  canIncludeSecrets?: boolean;
};

export const ExportMenuItem: FC<Props> = ({ onExport, canIncludeSecrets = false }) => {
  const [open, setOpen] = useState(false);

  const handleClick = () => {
    if (canIncludeSecrets) setOpen(true);
    else onExport({ includeSecrets: false });
  };

  const handleConfirm = (includeSecrets: boolean) => {
    // 先に閉じる（書き出しが例外を投げても、ダイアログが開いたまま残らないように）
    setOpen(false);
    onExport({ includeSecrets });
  };

  return (
    <>
      <MenuItem onClick={handleClick}>
        <ListItemIcon>
          <FileDownload fontSize='small' />
        </ListItemIcon>
        <ListItemText>設定をエクスポート</ListItemText>
      </MenuItem>
      <ExportSecretsDialog open={open} onConfirm={handleConfirm} onClose={() => setOpen(false)} />
    </>
  );
};
