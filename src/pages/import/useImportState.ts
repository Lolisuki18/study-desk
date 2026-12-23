import { useState } from 'react'
import type { Collection } from '../../types'
import { validateCollection } from '../../utils/validate'
import { isBundledId, refreshDataCollections } from '../../data'
import { useCustomCollections } from '../../services/storage/customCollections'
import { TEMPLATES, downloadJsonFile, type JsonTemplate } from '../../services/templates/examples'
import { addLesson, deleteLesson, lessonSize, looksLikeLesson, parseLesson, useLessons, type ListeningLesson } from '../../services/english/listeningLessons'
import { useToast } from '../../components/ui'
import { parseRawText } from '../../services/templates/rawParser'

export type ImportTab = 'raw' | 'upload' | 'templates' | 'manage'

/** All state and actions of the import page; each tab component reads what it needs from this object. */
export function useImportState() {
  const { toast } = useToast()
  const { customCollections, add, deleteCollection } = useCustomCollections()

  const [activeTab, setActiveTab] = useState<ImportTab>('raw')
  const [selectedTemplate, setSelectedTemplate] = useState<JsonTemplate>(TEMPLATES[0])
  const [copied, setCopied] = useState(false)

  // Smart Raw / AI Text state
  const [rawTitle, setRawTitle] = useState('')
  const [rawSubject, setRawSubject] = useState('')
  const [rawContent, setRawContent] = useState('')
  const [rawParsedResult, setRawParsedResult] = useState<Collection | null>(null)
  const [rawWarnings, setRawWarnings] = useState<string[]>([])
  const [rawSkipped, setRawSkipped] = useState(0)

  // Upload state
  const [jsonInput, setJsonInput] = useState('')
  const [fileName, setFileName] = useState('')
  const [parsedData, setParsedData] = useState<Collection | null>(null)
  const [parsedLesson, setParsedLesson] = useState<ListeningLesson | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null)
  const lessons = useLessons()
  const [deleteLessonTarget, setDeleteLessonTarget] = useState<ListeningLesson | null>(null)

  const handleFileChange = (file: File) => {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      setJsonInput(text)
      validateRawJson(text)
    }
    reader.readAsText(file)
  }

  const validateRawJson = (text: string) => {
    setParsedLesson(null)
    if (!text.trim()) {
      setParsedData(null)
      setValidationErrors([])
      return
    }

    try {
      const parsed = JSON.parse(text)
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
      setValidationErrors([`Lỗi cú pháp JSON: ${err instanceof Error ? err.message : String(err)}`])
    }
  }

  const handleSaveCollection = () => {
    if (!parsedData) return
    const res = add(parsedData)
    if (res.ok) {
      refreshDataCollections()
      toast.info(`Đã thêm thành công bộ học "${parsedData.title}"!`)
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
    const res = add(rawParsedResult)
    if (res.ok) {
      refreshDataCollections()
      toast.info(`Đã tạo bộ học "${rawParsedResult.title}" với ${rawParsedResult.items.length} câu!`)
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
    toast.info('Đã xóa bộ học tự tải lên')
    setDeleteTarget(null)
  }

  const handleCopyTemplate = (data: object) => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    toast.info('Đã sao chép mã JSON mẫu vào bộ nhớ tạm')
    setTimeout(() => setCopied(false), 2000)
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
    jsonInput,
    setJsonInput,
    fileName,
    setFileName,
    parsedData,
    setParsedData,
    parsedLesson,
    handleSaveLesson,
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
    validateRawJson,
    handleSaveCollection,
    handleParseRaw,
    handleSaveRawCollection,
    handleDelete,
    handleCopyTemplate,
    handleDownloadTemplate,
    toast,
  }
}

export type ImportState = ReturnType<typeof useImportState>
