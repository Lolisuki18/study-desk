import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { Collection } from '../../types'
import { validateCollection } from '../../utils/validate'
import { isBundledId, refreshDataCollections } from '../../data'
import { canEditDeck, useCustomCollections } from '../../services/storage/customCollections'
import { TEMPLATES, deckPrompt, downloadJsonFile, type JsonTemplate } from '../../services/templates/examples'
import { addLesson, deleteLesson, lessonSize, looksLikeLesson, parseLesson, useLessons, type ListeningLesson } from '../../services/english/listeningLessons'
import { addTask, deleteTask, looksLikeTask, parseTask, taskSummary, useTasks, type EnglishTask } from '../../services/english/englishTasks'
import { getIeltsTargetBand } from '../../services/english/ielts'
import { KIND_NAME, aiPrompt, parseJsonText } from '../../services/english/englishFiles'
import { useToast } from '../../components/ui'
import { useProgress } from '../../features/learning/ProgressContext'
import { parseRawText, toDeck } from '../../services/templates/rawParser'
import { mergeDeck } from '../../services/templates/mergeDeck'
import { SHEET_SAMPLES, downloadFile, isSheetFile, readSheetFile, toCsv } from '../../services/templates/sheet'
import { writeXlsx, XLSX_TYPE } from '../../utils/xlsx'

export type ImportTab = 'raw' | 'upload' | 'templates' | 'manage'

/** All state and actions of the import page; each tab component reads what it needs from this object. */
export function useImportState() {
  const { toast } = useToast()
  const { customCollections, add, deleteCollection } = useCustomCollections()
  const { forgetProgress } = useProgress()

  // the deck page sends the learner here to add to that deck
  const wanted = (useLocation().state as { into?: string } | null)?.into ?? ''
  const [activeTab, setActiveTab] = useState<ImportTab>(wanted ? 'upload' : 'raw')
  const [selectedTemplate, setSelectedTemplate] = useState<JsonTemplate>(TEMPLATES[0])
  const [copied, setCopied] = useState(false)

  // Smart Raw / AI Text state
  const [rawTitle, setRawTitle] = useState('')
  const [rawSubject, setRawSubject] = useState('')
  const [rawContent, setRawContent] = useState('')
  const [rawParsedResult, setRawParsedResult] = useState<Collection | null>(null)
  const [rawWarnings, setRawWarnings] = useState<string[]>([])
  const [rawSkipped, setRawSkipped] = useState(0)
  /** id of the uploaded deck to add to; empty = make a new deck */
  const [intoId, setIntoId] = useState(wanted)
  const targets = customCollections.filter((c) => canEditDeck(c.id))
  const into = targets.find((c) => c.id === intoId)
  const merged = into && rawParsedResult ? mergeDeck(into, rawParsedResult.items) : undefined

  // Upload state
  const [jsonInput, setJsonInput] = useState('')
  const [fileName, setFileName] = useState('')
  const [parsedData, setParsedData] = useState<Collection | null>(null)
  const [parsedLesson, setParsedLesson] = useState<ListeningLesson | null>(null)
  const [parsedTask, setParsedTask] = useState<EnglishTask | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null)
  const lessons = useLessons()
  const tasks = useTasks()
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<EnglishTask | null>(null)
  const [deleteLessonTarget, setDeleteLessonTarget] = useState<ListeningLesson | null>(null)

  const handleFileChange = (file: File) => {
    setFileName(file.name)
    setRawParsedResult(null)
    if (isSheetFile(file.name)) return void handleSheetFile(file)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      setJsonInput(text)
      validateRawJson(text)
    }
    reader.readAsText(file)
  }

  const handleSheetFile = async (file: File) => {
    setJsonInput('')
    validateRawJson('')
    try {
      const { items, warnings, skipped } = await readSheetFile(file.name, new Uint8Array(await file.arrayBuffer()))
      if (!items.length) return setValidationErrors(warnings.length ? warnings : ['File không có dòng nào để đọc.'])
      const title = file.name.replace(/\.\w+$/, '')
      setRawTitle(title)
      // a deck downloaded from here comes back under its id; the browser may have added " (1)"
      const own = targets.find((c) => c.id === title.replace(/ \(\d+\)$/, ''))
      setIntoId(own?.id ?? wanted)
      setRawParsedResult(toDeck(items, { title, subject: rawSubject.trim() || 'Bộ tự nhập', description: `Tạo từ file ${file.name}`, note: `Nhập từ file ${file.name}` }))
      setRawWarnings(warnings)
      setRawSkipped(skipped)
    } catch (e) {
      setValidationErrors([(e as Error).message])
    }
  }

  const handleDownloadSheet = (sample: (typeof SHEET_SAMPLES)[number], type: 'xlsx' | 'csv') => {
    const name = `mau-${sample.id}.${type}`
    if (type === 'xlsx') downloadFile(name, writeXlsx(sample.rows) as BlobPart, XLSX_TYPE)
    else downloadFile(name, toCsv(sample.rows), 'text/csv;charset=utf-8')
    toast.info(`Đã tải xuống file ${name}`)
  }

  const validateRawJson = (text: string) => {
    setParsedLesson(null)
    setParsedTask(null)
    if (!text.trim()) {
      setParsedData(null)
      setValidationErrors([])
      return
    }

    try {
      const parsed = parseJsonText(text) as Collection
      if (looksLikeTask(parsed)) {
        const { task, errors } = parseTask(parsed)
        setParsedData(null)
        setParsedTask(task ?? null)
        setValidationErrors(errors)
        return
      }
      if (looksLikeLesson(parsed)) {
        const { lesson, errors } = parseLesson(parsed)
        setParsedData(null)
        setParsedLesson(lesson ?? null)
        setValidationErrors(errors)
        return
      }
      const res = validateCollection(parsed)
      if (res.ok && isBundledId(parsed.id)) {
        setParsedData(null)
        setValidationErrors([`Mã bộ "${parsed.id}" trùng với một bộ học có sẵn trong app. Hãy đổi "id" thành mã khác để không lẫn tiến độ học.`])
      } else if (res.ok) {
        setParsedData(parsed as Collection)
        setValidationErrors([])
      } else {
        setParsedData(null)
        setValidationErrors(res.errors)
      }
    } catch (err: unknown) {
      setParsedData(null)
      setValidationErrors([`Lỗi cú pháp JSON, thường do câu trả lời của AI bị cắt giữa chừng hoặc bị chép thiếu. Chi tiết: ${err instanceof Error ? err.message : String(err)}`])
    }
  }

  /** the uploaded deck this file would replace: same id */
  const replaces = parsedData ? customCollections.find((c) => c.id === parsedData.id) : undefined

  /** `asNew` keeps the deck that has the same id and gives this one an id (and, if needed, a title) of its own. */
  const handleSaveCollection = (asNew = false) => {
    if (!parsedData) return
    let deck = parsedData
    if (asNew) {
      let n = 2
      while (isBundledId(`${parsedData.id}-${n}`) || customCollections.some((c) => c.id === `${parsedData.id}-${n}`)) n++
      const sameTitle = customCollections.some((c) => c.title === parsedData.title)
      deck = { ...parsedData, id: `${parsedData.id}-${n}`, title: sameTitle ? `${parsedData.title} (${n})` : parsedData.title }
    }
    const res = add(deck)
    if (res.ok) {
      refreshDataCollections()
      toast.info(replaces && !asNew ? `Đã cập nhật bộ học "${deck.title}".` : `Đã thêm thành công bộ học "${deck.title}"!`)
      setJsonInput('')
      setFileName('')
      setParsedData(null)
      setActiveTab('manage')
    } else {
      setValidationErrors(res.errors)
    }
  }

  const handleSaveLesson = () => {
    if (!parsedLesson) return
    const { ok, replaced } = addLesson(parsedLesson)
    if (!ok) {
      setValidationErrors(['Bộ nhớ của trình duyệt đã đầy hoặc đang bị chặn nên không lưu được bài nghe này.'])
      return
    }
    toast.info(`${replaced ? 'Đã cập nhật' : 'Đã thêm'} bài nghe "${parsedLesson.title}" (${lessonSize(parsedLesson)} câu).`)
    setJsonInput('')
    setFileName('')
    setParsedLesson(null)
    setValidationErrors([])
    setActiveTab('manage')
  }

  const handleSaveTask = () => {
    if (!parsedTask) return
    const { ok, replaced } = addTask(parsedTask)
    if (!ok) {
      setValidationErrors(['Bộ nhớ của trình duyệt đã đầy hoặc đang bị chặn nên không lưu được đề này.'])
      return
    }
    toast.info(`${replaced ? 'Đã cập nhật' : 'Đã thêm'} ${KIND_NAME[parsedTask.skill]} "${parsedTask.title}" (${taskSummary(parsedTask)}).`)
    setJsonInput('')
    setFileName('')
    setParsedTask(null)
    setActiveTab('manage')
  }

  const handleDeleteTask = (t: EnglishTask) => {
    if (deleteTask(t.id)) toast.info(`Đã xóa ${KIND_NAME[t.skill]} "${t.title}"`)
    else toast.error('Trình duyệt không cho lưu thay đổi nên chưa xóa được.')
    setDeleteTaskTarget(null)
  }

  const handleDeleteLesson = (id: string) => {
    if (deleteLesson(id)) toast.info('Đã xóa bài nghe tự tải lên')
    else toast.error('Trình duyệt không cho lưu thay đổi nên chưa xóa được bài nghe.')
    setDeleteLessonTarget(null)
  }

  const handleParseRaw = () => {
    try {
      const res = parseRawText(rawContent, {
        title: rawTitle || 'Bộ câu hỏi tự nhập',
        subject: rawSubject,
      })
      setRawParsedResult(res.collection)
      setRawWarnings(res.warnings)
      setRawSkipped(res.skipped)
      if (res.skipped > 0) toast.info(`Nhận diện được ${res.itemCount} câu, bỏ qua ${res.skipped} câu (xem lưu ý bên dưới).`)
      else toast.info(`Đã nhận diện thành công ${res.itemCount} câu hỏi!`)
    } catch (err: unknown) {
      toast.error((err instanceof Error && err.message) || 'Không thể phân tích văn bản này')
    }
  }

  const handleSaveRawCollection = () => {
    if (!rawParsedResult) return
    const deck = merged?.deck ?? { ...rawParsedResult, title: rawTitle.trim() || rawParsedResult.title, subject: rawSubject.trim() || rawParsedResult.subject }
    const res = add(deck)
    if (res.ok) {
      refreshDataCollections()
      toast.info(merged ? `Đã lưu vào bộ "${deck.title}": thêm ${merged.added}, cập nhật ${merged.updated}.` : `Đã tạo bộ học "${deck.title}" với ${deck.items.length} câu!`)
      setIntoId('')
      setFileName('')
      setRawContent('')
      setRawTitle('')
      setRawParsedResult(null)
      setRawWarnings([])
      setRawSkipped(0)
      setActiveTab('manage')
    } else {
      toast.error(res.errors[0] || 'Lỗi khi lưu bộ học')
    }
  }

  const handleDelete = (id: string) => {
    deleteCollection(id)
    refreshDataCollections()
    forgetProgress(id)
    toast.info('Đã xóa bộ học tự tải lên')
    setDeleteTarget(null)
  }

  const handleCopyTemplate = (data: object) => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    toast.info('Đã sao chép mã JSON mẫu vào bộ nhớ tạm')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyPrompt = async (tmpl: JsonTemplate) => {
    try {
      await navigator.clipboard.writeText(tmpl.english ? aiPrompt(tmpl.english, '', getIeltsTargetBand()) : deckPrompt(tmpl))
      toast.info(`Đã sao chép prompt. Dán vào ChatGPT hoặc Claude${tmpl.english ? '' : ' cùng tài liệu của bạn'}, rồi dán kết quả vào mục "Tải lên file".`)
    } catch {
      toast.error('Trình duyệt không cho sao chép tự động.')
    }
  }

  const handleCopyErrors = async () => {
    try {
      await navigator.clipboard.writeText(`File JSON bạn vừa soạn bị ứng dụng báo lỗi:
${validationErrors.map((e) => `- ${e}`).join('\n')}

Hãy sửa đúng các lỗi này, giữ nguyên nội dung và "id" của những phần khác, rồi gửi lại toàn bộ file trong một khối JSON hợp lệ, không viết gì thêm.`)
      toast.info('Đã sao chép. Dán vào cuộc trò chuyện với AI đã soạn file này.')
    } catch {
      toast.error('Trình duyệt không cho sao chép tự động.')
    }
  }

  const handleDownloadTemplate = (tmpl: JsonTemplate) => {
    downloadJsonFile(`mau-${tmpl.id}.json`, tmpl.data)
    toast.info(`Đã tải xuống file mau-${tmpl.id}.json`)
  }

  return {
    activeTab,
    setActiveTab,
    selectedTemplate,
    setSelectedTemplate,
    copied,
    rawTitle,
    setRawTitle,
    rawSubject,
    setRawSubject,
    rawContent,
    setRawContent,
    rawParsedResult,
    setRawParsedResult,
    rawWarnings,
    rawSkipped,
    targets,
    into,
    setIntoId,
    merged,
    jsonInput,
    setJsonInput,
    fileName,
    setFileName,
    parsedData,
    setParsedData,
    parsedLesson,
    handleSaveLesson,
    parsedTask,
    handleSaveTask,
    tasks,
    deleteTaskTarget,
    setDeleteTaskTarget,
    handleDeleteTask,
    handleCopyPrompt,
    lessons,
    deleteLessonTarget,
    setDeleteLessonTarget,
    handleDeleteLesson,
    validationErrors,
    setValidationErrors,
    deleteTarget,
    setDeleteTarget,
    customCollections,
    handleFileChange,
    handleDownloadSheet,
    validateRawJson,
    handleSaveCollection,
    replaces,
    handleCopyErrors,
    handleParseRaw,
    handleSaveRawCollection,
    handleDelete,
    handleCopyTemplate,
    handleDownloadTemplate,
    toast,
  }
}

export type ImportState = ReturnType<typeof useImportState>
