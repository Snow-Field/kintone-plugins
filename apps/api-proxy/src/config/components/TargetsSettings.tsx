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
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  type SxProps,
  type Theme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { FormSection } from '@kintone-plugin/ui';
import { type PluginConfig, PROXY_METHODS, type Target } from '@/shared/config';
import { overlappingTargets } from '@/shared/lib/targets';
import { TitleWithTip } from './InfoTip';
import { TargetDialog } from './TargetDialog';
import { DATA_CELL_PX, TargetRow } from './TargetRow';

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
 * 表の列の幅。CSS Grid（行は subgrid）で、値の列（URL / 説明・メソッド・ヘッダー）のあいだの間隔をセルの余白だけにそろえる
 * - URL / 説明・ヘッダー: minmax(auto, max-content)。幅が足りれば中身の幅、足りなければ短い方を先に収め、残りを長い方に回す。
 *   見出しの幅より狭くはしない（それでも収まらないときは TableContainer で横にスクロールする）
 * - 操作: 1fr。余った幅をここに集め、ボタンは右端に寄せる
 * - ほかの列: 中身の幅
 * table の表示を grid に変えると表としての役割が伝わらないブラウザがあるため、各要素に role を付ける
 */
const TABLE_GRID = {
  display: 'grid',
  gridTemplateColumns:
    'auto auto minmax(auto, max-content) max-content minmax(auto, max-content) 1fr',
  '& thead, & tbody, & tr': {
    display: 'grid',
    gridColumn: '1 / -1',
    gridTemplateColumns: 'subgrid',
  },
  // 行の高さいっぱいに伸ばして区切り線をそろえ、中身は縦の中央に置く
  '& th, & td': { display: 'flex', alignItems: 'center' },
} satisfies SxProps<Theme>;

/** 表の見出し（ⓘ 付き）。px は値の列の見出しで、行のセルと位置をそろえる */
const HeadCell: FC<{ title?: string; tips?: string[]; px?: number }> = ({ title, tips, px }) => (
  <TableCell role='columnheader' sx={{ px, fontWeight: 600, whiteSpace: 'nowrap' }}>
    {title && tips ? <TitleWithTip title={title} label={`${title}の説明`} lines={tips} /> : title}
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
        // 狭い画面では文字の列を縮め、それでも収まらないときは表を横にスクロールする（TABLE_GRID）
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size='small' role='table' sx={TABLE_GRID}>
            <TableHead role='rowgroup'>
              <TableRow role='row'>
                <HeadCell />
                <HeadCell title='有効' />
                <HeadCell title='URL / 説明' px={DATA_CELL_PX} />
                <HeadCell title='メソッド' px={DATA_CELL_PX} />
                <HeadCell title='ヘッダー' tips={HEADER_TIPS} px={DATA_CELL_PX} />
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
                <TableBody role='rowgroup'>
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
