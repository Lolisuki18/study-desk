import { addTask, deleteTask, parseTask, taskSummary, useTasks, type EnglishTask, type Skill } from '../../services/english/englishTasks'
import { KIND_NAME } from '../../services/english/englishFiles'
import { useToast } from '../ui'
import { JsonBar } from './JsonBar'

/** The bar is at the foot of the room and the exercise at its top. Later, because a closing dialog gives the focus back to the bar. */
const showExercise = () => setTimeout(() => globalThis.window?.scrollTo({ top: 0 })) // no window left when a test ends first

/** Upload bar of the reading, speaking and writing rooms. `selectedId` is the task on screen, bundled or uploaded. */
export function TaskBar<S extends Skill>({
  skill,
  selectedId,
  onAdd,
  onDelete,
}: {
  skill: S
  selectedId: string
  onAdd: (t: Extract<EnglishTask, { skill: S }>) => void
  onDelete: () => void
}) {
  const { toast } = useToast()
  const selected = useTasks().find((t) => t.id === selectedId)
  return (
    <JsonBar
      kind={skill}
      selectedTitle={selected?.title}
      onJson={(raw) => {
        const { task, errors } = parseTask(raw)
        if (!task) return errors
        if (task.skill !== skill) return [`File này là ${KIND_NAME[task.skill]}. Hãy tải lên ở phòng tương ứng.`]
        const { ok, replaced } = addTask(task)
        if (!ok) return ['Bộ nhớ của trình duyệt đã đầy hoặc đang bị chặn nên không lưu được bài này.']
        toast.success(`${replaced ? 'Đã cập nhật' : 'Đã thêm'} ${KIND_NAME[skill]} "${task.title}" (${taskSummary(task)}).`)
        onAdd(task as Extract<EnglishTask, { skill: S }>)
        showExercise()
        return []
      }}
      onDelete={() => {
        if (!selected || !deleteTask(selected.id)) return
        onDelete()
        showExercise()
      }}
    />
  )
}
