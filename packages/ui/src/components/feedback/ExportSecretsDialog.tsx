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
import { darken } from '@mui/material/styles';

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
          シークレット値も含めてエクスポートしますか？
          <br />
          含めない場合は、ヘッダーとデータはキーだけを書き出します。
        </DialogContentText>
        <Alert id='export-secrets-warning' severity='warning' sx={{ mt: 2 }}>
          値を含めたファイルは、共有せずに使い終わったら削除してください。
          <br />
          漏洩の恐れがあるときは、トークン等を無効にして作り直してください。
        </Alert>
      </DialogContent>
      <DialogActions>
        <Button
          variant='contained'
          color='warning'
          onClick={() => onConfirm(true)}
          // 白い文字を読みやすくするため、既定の warning.main より濃い色にする
          sx={(theme) => ({
            color: 'common.white',
            bgcolor: 'warning.dark',
            '&:hover': { bgcolor: darken(theme.palette.warning.dark, 0.15) },
          })}
        >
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
