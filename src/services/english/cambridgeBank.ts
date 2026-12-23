import type { ReadingDrillPassage } from './readingLab'

export interface CambridgeReadingTest {
  id: string
  title: string
  domain: string
  summary: string
  paragraphs: {
    label: string
    textEn: string
    textVi: string
  }[]
  questions: {
    id: string
    statement: string
    correct: 'TRUE' | 'FALSE' | 'NOT GIVEN'
    explanationVi: string
    locatingSentence: string
    keyVocabulary: { word: string; meaningVi: string }[]
  }[]
  vocabularyTable: { word: string; ipa: string; meaningVi: string }[]
}

export const CAMBRIDGE_READING_TESTS: CambridgeReadingTest[] = [
  {
    id: 'cam18-t1-urban-farming',
    title: 'Urban Agriculture: Cultivating the Future in Modern Megacities',
    domain: 'Agricultural Science & Urban Ecology',
    summary:
      'Nghiên cứu về mô hình nông nghiệp đô thị cao tầng (vertical farming) nhằm giải quyết vấn đề an ninh lương thực và giảm dấu chân carbon.',
    paragraphs: [
      {
        label: 'A',
        textEn:
          'In contemporary metropolitan clusters, vertical hydroponic agriculture is transitioning from an experimental architectural novelty into a viable commercial imperative. With global demographics projected to eclipse nine billion by 2050, traditional open-field arable cultivation is confronting acute geographic limitations. Intensive traditional agriculture accounts for nearly seventy percent of global freshwater withdrawals and precipitates widespread soil depletion through chemical run-off.',
        textVi:
          'Tại các cụm đô thị hiện đại, thủy canh theo chiều dọc đang chuyển từ một ý tưởng kiến trúc thử nghiệm thành một yêu cầu thương mại khả thi. Với dân số toàn cầu dự kiến vượt chín tỷ người vào năm 2050, canh tác ngoài đồng theo lối truyền thống đang đối mặt với những giới hạn địa lý gay gắt. Nông nghiệp thâm canh truyền thống chiếm gần bảy mươi phần trăm lượng nước ngọt khai thác trên toàn cầu và làm đất bạc màu trên diện rộng do hóa chất bị rửa trôi.',
      },
      {
        label: 'B',
        textEn:
          'Vertical farms deploy closed-loop recirculating irrigation networks that slash water consumption by up to ninety-five percent compared with conventional farming. Furthermore, because crops are cultivated within strictly controlled ambient environments shielded from adverse climatic perturbations, growers completely eliminate the imperative for synthetic chemical pesticides. LED photosynthetic lighting calibrated to optimal spectral wavelengths accelerates photosynthetic efficiency, enabling continuous year-round harvest cycles.',
        textVi:
          'Các trang trại thẳng đứng dùng mạng lưới tưới tuần hoàn khép kín, giúp giảm tới chín mươi lăm phần trăm lượng nước tiêu thụ so với canh tác thông thường. Hơn nữa, vì cây được trồng trong môi trường kiểm soát nghiêm ngặt, tránh được thời tiết bất lợi, người trồng hoàn toàn không cần đến thuốc trừ sâu hóa học tổng hợp. Đèn LED được chỉnh theo bước sóng tối ưu giúp tăng hiệu suất quang hợp, cho phép thu hoạch liên tục quanh năm.',
      },
      {
        label: 'C',
        textEn:
          'Nonetheless, detractors underscore the exorbitant capital expenditures required to erect and operate vertical facilities. The astronomical electricity demand incurred by artificial illumination and climate-control chillers remains a critical ecological bottleneck. Unless urban facilities are energized by localized renewable micro-grids, their operational carbon footprint can paradoxically surpass that of traditional logistics networks.',
        textVi:
          'Tuy nhiên, những người chỉ trích nhấn mạnh chi phí đầu tư quá lớn để xây dựng và vận hành các cơ sở thẳng đứng. Nhu cầu điện khổng lồ của hệ thống chiếu sáng nhân tạo và máy làm lạnh điều hòa khí hậu vẫn là một điểm nghẽn sinh thái nghiêm trọng. Nếu các cơ sở trong đô thị không được cấp điện từ lưới điện tái tạo cục bộ, dấu chân carbon khi vận hành của chúng có thể lại vượt cả các mạng lưới vận chuyển truyền thống.',
      },
    ],
    questions: [
      {
        id: 'cam18-q1',
        statement:
          'Traditional open-field farming consumes a minor percentage of the worldwide freshwater supply.',
        correct: 'FALSE',
        locatingSentence:
          'Intensive traditional agriculture accounts for nearly seventy percent of global freshwater withdrawals.',
        explanationVi:
          'Đoạn A nêu rõ: nông nghiệp truyền thống chiếm tới gần 70% lượng nước ngọt khai thác toàn cầu, do đó nhận định "consumes a minor percentage" (chiếm tỷ lệ nhỏ) là hoàn toàn sai (FALSE).',
        keyVocabulary: [
          { word: 'freshwater withdrawals', meaningVi: 'lượng nước ngọt khai thác' },
          { word: 'minor percentage', meaningVi: 'tỷ lệ nhỏ' },
        ],
      },
      {
        id: 'cam18-q2',
        statement:
          'Vertical agriculture eradicates the necessity of applying artificial pest control substances.',
        correct: 'TRUE',
        locatingSentence:
          'growers completely eliminate the imperative for synthetic chemical pesticides.',
        explanationVi:
          'Đoạn B xác nhận: người trồng hoàn toàn loại bỏ nhu cầu sử dụng thuốc trừ sâu hóa học nhân tạo ("completely eliminate the imperative for synthetic chemical pesticides"), trùng khớp với nhận định (TRUE).',
        keyVocabulary: [
          { word: 'eradicate the necessity', meaningVi: 'loại bỏ hoàn toàn sự cần thiết' },
          { word: 'synthetic chemical pesticides', meaningVi: 'thuốc trừ sâu hóa học tổng hợp' },
        ],
      },
      {
        id: 'cam18-q3',
        statement:
          'The majority of vertical farms worldwide are currently powered by solar panel micro-grids.',
        correct: 'NOT GIVEN',
        locatingSentence:
          'Unless urban facilities are energized by localized renewable micro-grids, their operational carbon footprint can paradoxically surpass...',
        explanationVi:
          'Đoạn C chỉ cảnh báo rằng "trừ khi các cơ sở được cấp điện bằng mạng lưới tái tạo, nếu không...", chứ không có thông tin về việc đa số trang trại hiện tại đã chạy bằng năng lượng mặt trời hay chưa (NOT GIVEN).',
        keyVocabulary: [
          { word: 'operational carbon footprint', meaningVi: 'dấu chân carbon trong vận hành' },
          { word: 'localized renewable micro-grids', meaningVi: 'lưới điện cục bộ dùng năng lượng tái tạo' },
        ],
      },
    ],
    vocabularyTable: [
      { word: 'hydroponic', ipa: '/ˌhaɪ.drəˈpɒn.ɪk/', meaningVi: 'thuộc phương pháp trồng cây thủy canh' },
      { word: 'imperative', ipa: '/ɪmˈper.ə.tɪv/', meaningVi: 'nhu cầu cấp bách, điều bắt buộc phải làm' },
      { word: 'depletion', ipa: '/dɪˈpliː.ʃən/', meaningVi: 'sự cạn kiệt, hao mòn' },
      { word: 'photosynthetic', ipa: '/ˌfəʊ.təʊ.sɪnˈθet.ɪk/', meaningVi: 'thuộc về quang hợp' },
      { word: 'exorbitant', ipa: '/ɪɡˈzɔː.bɪ.tənt/', meaningVi: 'quá cao, cắt cổ (về chi phí)' },
    ],
  },
  {
    id: 'cam19-t2-ancient-languages',
    title: 'Deciphering The Indus Script: Computational Archaeology',
    domain: 'Linguistics & Computational History',
    summary:
      'Giải mã văn tự nền văn minh sông Ấn bằng công nghệ máy học và phân tích tần suất ký tự.',
    paragraphs: [
      {
        label: 'A',
        textEn:
          'The enigmatic Indus Valley civilization, flourishing between 2600 and 1900 BCE across modern-day Pakistan and northwest India, left behind thousands of miniature carved steatite seals. Despite over a century of sustained epigraphic scrutiny, the underlying linguistic structure encoded within these pictographic glyphs remains stubbornly unreadable.',
        textVi:
          'Nền văn minh sông Ấn bí ẩn, phát triển rực rỡ từ năm 2600 đến 1900 TCN trên vùng đất nay là Pakistan và tây bắc Ấn Độ, đã để lại hàng nghìn con dấu nhỏ chạm khắc bằng đá steatit. Dù đã trải qua hơn một thế kỷ nghiên cứu văn khắc liên tục, cấu trúc ngôn ngữ được mã hóa bên trong những ký tự tượng hình này vẫn chưa thể đọc được.',
      },
      {
        label: 'B',
        textEn:
          'Recent breakthroughs in computational linguistics have revitalized the field. By treating inscription sequences as probabilistic Markov chains, researchers measured the entropic conditional probability of sign succession. The resulting statistical patterns demonstrated an intermediate entropy profile identical to known natural spoken languages, debunking previous skeptic claims that the inscriptions were merely decorative clan heraldry.',
        textVi:
          'Những đột phá gần đây trong ngôn ngữ học tính toán đã làm sống lại lĩnh vực này. Bằng cách coi các chuỗi văn khắc như chuỗi xác suất Markov, các nhà nghiên cứu đã đo xác suất có điều kiện theo entropy của việc ký tự này nối tiếp ký tự kia. Các mẫu thống kê thu được cho thấy mức entropy trung gian giống hệt các ngôn ngữ nói tự nhiên đã biết, bác bỏ ý kiến hoài nghi trước đây rằng các văn khắc chỉ là huy hiệu trang trí của thị tộc.',
      },
    ],
    questions: [
      {
        id: 'cam19-q1',
        statement:
          'Epigraphers successfully deciphered the full grammatical syntax of the Indus script in the early 20th century.',
        correct: 'FALSE',
        locatingSentence:
          'the underlying linguistic structure encoded within these pictographic glyphs remains stubbornly unreadable.',
        explanationVi:
          'Đoạn A khẳng định đến tận ngày nay cấu trúc ngôn ngữ của văn tự sông Ấn vẫn chưa thể giải mã ("remains stubbornly unreadable"), do đó nhận định đã giải mã thành công từ đầu thế kỷ 20 là sai (FALSE).',
        keyVocabulary: [
          { word: 'epigraphers', meaningVi: 'các nhà nghiên cứu văn khắc cổ đại' },
          { word: 'stubbornly unreadable', meaningVi: 'vẫn không thể đọc được' },
        ],
      },
      {
        id: 'cam19-q2',
        statement:
          'Statistical entropy analysis confirmed that the symbols share characteristics with spoken human languages.',
        correct: 'TRUE',
        locatingSentence:
          'The resulting statistical patterns demonstrated an intermediate entropy profile identical to known natural spoken languages.',
        explanationVi:
          'Đoạn B xác nhận: phân tích entropy thống kê cho thấy mẫu hình giống hệt các ngôn ngữ nói tự nhiên ("identical to known natural spoken languages"), nên nhận định là đúng (TRUE).',
        keyVocabulary: [
          { word: 'statistical entropy', meaningVi: 'độ đo entropy thống kê' },
          { word: 'natural spoken languages', meaningVi: 'ngôn ngữ nói tự nhiên' },
        ],
      },
    ],
    vocabularyTable: [
      { word: 'enigmatic', ipa: '/ˌen.ɪɡˈmæt.ɪk/', meaningVi: 'bí ẩn, khó hiểu' },
      { word: 'epigraphic', ipa: '/ˌep.ɪˈɡræf.ɪk/', meaningVi: 'thuộc về văn khắc cổ học' },
      { word: 'pictographic', ipa: '/ˌpɪk.təˈɡræf.ɪk/', meaningVi: 'thuộc chữ tượng hình' },
      { word: 'debunk', ipa: '/diːˈbʌŋk/', meaningVi: 'bác bỏ một quan niệm sai lầm' },
      { word: 'heraldry', ipa: '/ˈher.əl.dri/', meaningVi: 'phù hiệu gia tộc, huy hiệu' },
    ],
  },
]

/** The same texts as ordinary reading exercises, so their questions share the checking and the review schedule. */
export const BILINGUAL_PASSAGES: ReadingDrillPassage[] = CAMBRIDGE_READING_TESTS.map((t) => ({
  id: t.id,
  title: t.title,
  academicField: t.domain,
  passage: t.paragraphs.map((p) => `${p.label}. ${p.textEn}`).join('\n'),
  questions: t.questions.map((q) => ({ id: q.id, statement: q.statement, correct: q.correct, explanation: q.explanationVi, referenceQuote: q.locatingSentence })),
}))
