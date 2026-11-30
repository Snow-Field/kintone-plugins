import type { FC, ReactNode } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { useSortable } from '@dnd-kit/sortable';
import { Box, Chip, IconButton, TableCell, TableRow, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import EditIcon from '@mui/icons-material/Edit';
import { FormSwitch } from '@kintone-plugin/ui';
import type { PluginConfig } from '@/shared/config';

type Props = {
  /** 並べ替えの識別子（useFieldArray の行の key） */
  sortableId: string;
  index: number;
  onEdit: () => void;
  /** この行の後ろに接続先を足す */
  onInsertAfter: () => void;
  onRemove: () => void;
};

/** 値が無いときの表示 */
const Empty: FC = () => (
  <Typography component='span' variant='body2' sx={{ color: 'text.secondary' }}>
    —
  </Typography>
);

/**
 * 1行で出し、列の幅に収まらない分は省略する（カーソルを乗せると全体を出す）
 * 列の幅は見出しの割合で決まり、値の長さでは変わらない（セルに TEXT_CELL を付ける。割合は TargetsSettings の見出し）
 */
const Clamp: FC<{ text: string }> = ({ text }) =>
  text ? (
    <Tooltip title={text} placement='top-start'>
      <Box
        component='span'
        sx={{
          display: 'block',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </Box>
    </Tooltip>
  ) : (
    <Empty />
  );

/** 文字の列のセル。中身の幅で列を広げず、見出しで決めた割合の幅に収める */
const TEXT_CELL = { maxWidth: 0 } as const;

/**
 * セルの中を同じ高さの2段に分ける（1段目: URL・メソッド・ヘッダー、2段目: 説明）
 * 段の高さを決めておき、説明が空の行や Chip のある列でも、どの行・列も高さと位置がそろうようにする
 * 段の高さは Chip（size small）の 24px。文字を大きくして 24px を超えたときは、重ならないよう段の方を伸ばす
 * text は文字の列（TEXT_CELL のセル）で付け、中身をセルの幅まで縮めて省略させる。
 * 付けない列（メソッド）は、中身の幅で列を広げる（付けると Chip が隣の列にはみ出す）
 */
const TwoLines: FC<{ top: ReactNode; bottom?: ReactNode; text?: boolean }> = ({
  top,
  bottom,
  text = false,
}) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: text ? 'minmax(0, 1fr)' : undefined,
      gridTemplateRows: 'repeat(2, minmax(24px, auto))',
      alignItems: 'center',
    }}
  >
    <div>{top}</div>
    <div>{bottom}</div>
  </Box>
);

/** 接続先1件の一覧の行（読み取り専用。編集はダイアログで行う） */
export const TargetRow: FC<Props> = ({ sortableId, index, onEdit, onInsertAfter, onRemove }) => {
  const { control } = useFormContext<PluginConfig>();
  const target = useWatch({ control, name: `targets.${index}` });
  const { errors } = useFormState({ control, name: `targets.${index}` });
  const hasError = errors.targets?.[index] !== undefined;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId,
  });
  if (!target) return null;

  const headerKeys = target.headers.map((h) => h.key).join(', ');
  const dim = target.enabled ? 1 : 0.45;

  return (
    <TableRow
      ref={setNodeRef}
      // 並べ替えの動きは dnd-kit が毎フレーム計算するので、sx ではなく style で渡す
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      sx={{
        position: 'relative',
        zIndex: isDragging ? 1 : 'auto',
        bgcolor: isDragging ? 'action.hover' : undefined,
        '& > td': { py: 1 },
      }}
    >
      <TableCell sx={{ px: 0.5, whiteSpace: 'nowrap', color: 'text.secondary' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title='ドラッグして並べ替え'>
            <IconButton
              {...attributes}
              {...listeners}
              size='small'
              aria-label={`接続先 ${index + 1} を並べ替え`}
              sx={{ cursor: 'grab', color: 'text.disabled' }}
            >
              <DragIndicatorIcon fontSize='small' />
            </IconButton>
          </Tooltip>
          {index + 1}
          {/* 誤りの印は無効な行でも見落とさないよう、薄くしない */}
          {hasError && (
            <Tooltip title='「編集」を開くと、誤りの理由が出ます'>
              <Chip label='要修正' color='error' size='small' variant='outlined' />
            </Tooltip>
          )}
        </Box>
      </TableCell>
      <TableCell sx={{ px: 0.5 }}>
        <FormSwitch<PluginConfig>
          name={`targets.${index}.enabled`}
          size='small'
          slotProps={{ input: { 'aria-label': `接続先 ${index + 1} を有効にする` } }}
        />
      </TableCell>
      {/* 無効な行は薄く出す（操作のボタンとスイッチは除く） */}
      <TableCell sx={{ ...TEXT_CELL, opacity: dim }}>
        <TwoLines
          text
          top={<Clamp text={target.url} />}
          bottom={
            <Box sx={{ color: 'text.secondary' }}>
              <Clamp text={target.memo} />
            </Box>
          }
        />
      </TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap', opacity: dim }}>
        <TwoLines
          top={
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {target.methods.length === 0 ? (
                <Empty />
              ) : (
                target.methods.map((m) => <Chip key={m} label={m} size='small' />)
              )}
            </Box>
          }
        />
      </TableCell>
      <TableCell sx={{ ...TEXT_CELL, opacity: dim }}>
        <TwoLines text top={<Clamp text={headerKeys} />} />
      </TableCell>
      <TableCell sx={{ px: 0.5, whiteSpace: 'nowrap' }}>
        <Tooltip title='編集'>
          <IconButton aria-label={`接続先 ${index + 1} を編集`} onClick={onEdit}>
            <EditIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title='この下に追加'>
          <IconButton aria-label={`接続先 ${index + 1} の下に追加`} onClick={onInsertAfter}>
            <AddIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title='削除'>
          <IconButton aria-label={`接続先 ${index + 1} を削除`} onClick={onRemove} color='error'>
            <DeleteIcon />
          </IconButton>
        </Tooltip>
      </TableCell>
    </TableRow>
  );
};
