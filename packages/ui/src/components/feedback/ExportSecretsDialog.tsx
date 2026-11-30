import type { FC } from 'react';
import {
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: (includeSecrets: boolean) => void;
};

/** エクスポートに秘密の値を含めるかを選ぶ。既定（Enter）は含めない */
export const ExportSecretsDialog: FC<Props> = ({ open, onConfirm, onClose }) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby='export-secrets-title'
      aria-describedby='export-secrets-description export-secrets-warning'
    >
      <DialogTitle id='export-secrets-title'>設定のエクスポート</DialogTitle>
      <DialogContent>
        <DialogContentText id='export-secrets-description'>
          秘密の値（API
          トークンなど）も含めてエクスポートしますか？含めない場合は、キーだけを書き出します。
        </DialogContentText>
        <Alert id='export-secrets-warning' severity='warning' sx={{ mt: 2 }}>
          値を含めたファイルは、開ける人なら誰でも値を読めます。共有せず、使い終わったら削除してください。漏れたおそれがあるときは、トークンなどを無効にして作り直してください。
        </Alert>
      </DialogContent>
      <DialogActions>
        <Button variant='outlined' color='warning' onClick={() => onConfirm(true)}>
          値を含める
        </Button>
        <Button variant='contained' color='primary' onClick={() => onConfirm(false)} autoFocus>
          キーのみ
        </Button>
        <Button variant='contained' color='inherit' onClick={onClose}>
          キャンセル
        </Button>
      </DialogActions>
    </Dialog>
  );
};
