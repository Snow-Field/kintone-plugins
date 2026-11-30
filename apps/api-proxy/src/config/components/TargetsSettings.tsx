import { type FC, useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { nanoid } from 'nanoid';
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  Alert,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { FormSection } from '@kintone-plugin/ui';
import { type PluginConfig, PROXY_METHODS, type Target } from '@/shared/config';
import { overlappingTargets } from '@/shared/lib/targets';
import { TitleWithTip } from './InfoTip';
import { TargetDialog } from './TargetDialog';
import { TargetRow } from './TargetRow';

const createTarget = (): Target => ({
  id: nanoid(),
  url: '',
  methods: [...PROXY_METHODS],
  headers: [],
  data: [],
  memo: '',
  enabled: true,
});

const HEADER_TIPS = [
  'キーだけを出しています。値は「編集」の中でだけ見えます',
  'キーは利用者からも見えます',
];

/**
 * 表の見出し（ⓘ 付き）
 * width を省いた列は 1px にして中身の幅まで縮め、割合を指定した文字の列（URL・ヘッダー・説明）が残りの幅を
 * おおよそその比で分ける。文字の列は、TargetRow の TEXT_CELL と組で働く
 * minWidth は、列がそれより狭くならないようにする（文字の列のセルは中身の幅を列に伝えないため）
 */
const HeadCell: FC<{ title?: string; tips?: string[]; width?: string; minWidth?: number }> = ({
  title,
  tips,
  width = '1px',
  minWidth,
}) => (
  <TableCell sx={{ width, fontWeight: 600, whiteSpace: 'nowrap' }}>
    <Box sx={{ minWidth }}>
      {title && tips ? <TitleWithTip title={title} label={`${title}の説明`} lines={tips} /> : title}
    </Box>
  </TableCell>
);

/** 接続先タブ */
export const TargetsSettings: FC = () => {
  const { control } = useFormContext<PluginConfig>();
  const { fields, insert, move, remove, update } = useFieldArray({
    control,
    name: 'targets',
    keyName: 'fieldKey',
  });
  const targets = useWatch({ control, name: 'targets' }) ?? [];
  const overlaps = overlappingTargets(targets);
  /** 編集ダイアログで開いている接続先と位置（追加なら、入る位置） */
  const [editing, setEditing] = useState<{ target: Target; index: number; isNew: boolean } | null>(
    null
  );
  const others = editing ? targets.filter((_, i) => editing.isNew || i !== editing.index) : [];

  const openNew = (index: number) => setEditing({ target: createTarget(), index, isNew: true });
  const applyEditing = (target: Target) => {
    if (!editing) return;
    if (editing.isNew) insert(editing.index, target);
    else update(editing.index, target);
    setEditing(null);
  };
  // キーボードでも並べ替えられるようにする（取っ手にフォーカスして Space → 矢印キー）
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = fields.findIndex((f) => f.fieldKey === active.id);
    const to = fields.findIndex((f) => f.fieldKey === over.id);
    if (from !== -1 && to !== -1) move(from, to);
  };

  return (
    <FormSection>
      {overlaps.map(([a, b]) => (
        <Alert key={`${a}-${b}`} severity='info' sx={{ mb: 2 }}>
          {`接続先 ${a + 1} と ${b + 1} は URL が重なっています（長く一致した方の値が優先されます）`}
        </Alert>
      ))}

      {fields.length > 0 && (
        // 画面が狭いときは文字の列を縮め、それでも収まらないときは表を横にスクロールする
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <HeadCell />
                <HeadCell title='有効' />
                <HeadCell title='URL' width='45%' />
                <HeadCell title='メソッド' />
                <HeadCell title='ヘッダー' tips={HEADER_TIPS} width='20%' />
                {/* 「要修正」の印が、右の操作のボタンに重ならない幅を残す */}
                <HeadCell title='説明' width='35%' minWidth={120} />
                <HeadCell />
              </TableRow>
            </TableHead>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={fields.map((f) => f.fieldKey)}
                strategy={verticalListSortingStrategy}
              >
                <TableBody>
                  {fields.map((field, i) => (
                    <TargetRow
                      key={field.fieldKey}
                      sortableId={field.fieldKey}
                      index={i}
                      onEdit={() =>
                        setEditing({ target: targets[i] ?? createTarget(), index: i, isNew: false })
                      }
                      onInsertAfter={() => openNew(i + 1)}
                      onRemove={() => remove(i)}
                    />
                  ))}
                </TableBody>
              </SortableContext>
            </DndContext>
          </Table>
        </TableContainer>
      )}
      <Button
        variant='outlined'
        startIcon={<AddIcon />}
        onClick={() => openNew(fields.length)}
        sx={{ mt: fields.length > 0 ? 2 : 0, py: 1, width: '100%', borderStyle: 'dashed' }}
      >
        接続先を追加
      </Button>
      {editing && (
        <TargetDialog
          // 開くたびに作り直す（前に開いた接続先の値を残さないため）
          key={`${editing.isNew ? 'new' : 'edit'}-${editing.index}-${editing.target.id}`}
          editing={editing}
          others={others}
          onApply={applyEditing}
          onClose={() => setEditing(null)}
        />
      )}
    </FormSection>
  );
};
