import { useCallback } from 'react';
import { useFormContext } from 'react-hook-form';
import { useSnackbar, type VariantType } from 'notistack';

type UseExportConfigProps<T> = {
  /** プラグイン名 */
  pluginName: string;
  /** 書き出す前に変換する（秘密を除くなど） */
  transform?: (config: T) => unknown;
  /** 完了時のメッセージ（任意） */
  message?: string;
  /** 完了時のメッセージの種類（任意） */
  variant?: VariantType;
  /** ファイル名の日付の後ろに付ける文字（任意。秘密を含めたファイルを見分けるためなど） */
  fileNameSuffix?: string;
};

export const useExportConfig = <T extends Record<string, unknown>>({
  pluginName,
  transform,
  message = '設定情報をエクスポートしました',
  variant = 'success',
  fileNameSuffix = '',
}: UseExportConfigProps<T>) => {
  const { getValues } = useFormContext<T>();
  const { enqueueSnackbar } = useSnackbar();

  const exportConfig = useCallback(() => {
    const values = getValues();
    const config = transform ? transform(values) : values;
    const jsonString = JSON.stringify(config, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${pluginName}_${new Date().toISOString().split('T')[0]}${fileNameSuffix}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    enqueueSnackbar(message, { variant });
  }, [pluginName, transform, message, variant, fileNameSuffix, getValues, enqueueSnackbar]);

  return exportConfig;
};
