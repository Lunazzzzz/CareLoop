import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

export type LanguageCode = 'en' | 'zh' | 'ru' | 'ko' | 'tr' | 'ar' | 'kk';

const languageStorageKey = 'careloop_language';

const languageLabels: Record<LanguageCode, string> = {
  en: 'English',
  zh: '中文',
  ru: 'Русский',
  ko: '한국어',
  tr: 'Türkçe',
  ar: 'العربية',
  kk: 'Қазақша',
};

export const languageLocales: Record<LanguageCode, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ru: 'ru-RU',
  ko: 'ko-KR',
  tr: 'tr-TR',
  ar: 'ar',
  kk: 'kk-KZ',
};

type TranslationEntry = Partial<Record<Exclude<LanguageCode, 'en'>, string>>;

const translations: Record<string, TranslationEntry> = {
  'Language': { zh: '语言', ru: 'Язык' },
  'App language': { zh: '应用语言', ru: 'Язык приложения', ko: '앱 언어', tr: 'Uygulama dili', ar: 'لغة التطبيق', kk: 'Қолданба тілі' },
  'Choose the language CareLoop uses across the landing page, login, and web app.': {
    zh: '选择 CareLoop 在落地页、登录和网页版中使用的语言。',
    ru: 'Выберите язык CareLoop для лендинга, входа и веб-приложения.',
    ko: '랜딩 페이지, 로그인, 웹 앱에서 CareLoop가 사용할 언어를 선택하세요.',
    tr: 'CareLoop’un açılış sayfası, giriş ve web uygulamasında kullanacağı dili seçin.',
    ar: 'اختر اللغة التي يستخدمها CareLoop في صفحة الهبوط وتسجيل الدخول وتطبيق الويب.',
    kk: 'CareLoop қону бетінде, кіруде және веб-қолданбада қолданатын тілді таңдаңыз.',
  },
  'Care for one parent, coordinated by the whole family': {
    zh: '照护一位长辈，全家一起协调',
    ru: 'Забота об одном родителе, координация всей семьей',
  },
  'A shared workspace for families caring for an aging parent, with tasks, appointments, reminders, notes, and care updates in one place.': {
    zh: '一个为照护年迈父母的家庭准备的共享工作空间，把任务、预约、提醒、笔记和照护更新放在同一个地方。',
    ru: 'Общее пространство для семей, заботящихся о пожилом родителе: задачи, встречи, напоминания, заметки и обновления ухода в одном месте.',
  },
  'Download app': { zh: '下载应用', ru: 'Скачать приложение' },
  'Use web app': { zh: '使用网页版', ru: 'Открыть веб-версию' },
  'Care circle': { zh: '照护圈', ru: 'Круг заботы' },
  'Today': { zh: '今天', ru: 'Сегодня' },
  'Try the product story': { zh: '体验产品流程', ru: 'Посмотреть, как работает продукт' },
  'A tiny interactive tour of the real CareLoop flow.': {
    zh: '一个简短可互动的 CareLoop 真实流程预览。',
    ru: 'Короткий интерактивный обзор реального процесса CareLoop.',
  },
  'Click through the parts families actually use: the elder check-in, care hub, shared calendar, and group chat.': {
    zh: '点击查看家庭真正会用到的部分：长辈问候、照护中心、共享日历和群聊。',
    ru: 'Переключайтесь между разделами, которыми семья реально пользуется: проверка самочувствия, центр ухода, общий календарь и чат.',
  },
  'CareLoop Companion': { zh: 'CareLoop 陪伴助手', ru: 'CareLoop Companion' },
  'Care Hub': { zh: '照护中心', ru: 'Центр ухода' },
  'Calendar': { zh: '日历', ru: 'Календарь' },
  'Messages': { zh: '消息', ru: 'Сообщения' },
  'Elder default page': { zh: '长辈默认页面', ru: 'Стартовая страница старшего' },
  'Talk to CareLoop': { zh: '和 CareLoop 说话', ru: 'Поговорить с CareLoop' },
  'Hi Margaret, ready to check in?': { zh: '嗨 Margaret，准备好聊一聊了吗？', ru: 'Здравствуйте, Маргарет. Готовы поговорить?' },
  'CareLoop asks one gentle question at a time, then organizes the useful details for the family.': {
    zh: 'CareLoop 一次只问一个温和的问题，然后把有用信息整理给家人。',
    ru: 'CareLoop задает по одному мягкому вопросу и затем整理вает важные детали для семьи.',
  },
  'Repeat question': { zh: '重复问题', ru: 'Повторить вопрос' },
  'Switch to text': { zh: '切换到文字', ru: 'Перейти к тексту' },
  'End talk': { zh: '结束对话', ru: 'Закончить разговор' },
  'Tasks': { zh: '任务', ru: 'Задачи' },
  'Appointments': { zh: '预约', ru: 'Встречи' },
  'Medications': { zh: '用药', ru: 'Лекарства' },
  'Pick up prescription': { zh: '取处方药', ru: 'Забрать рецепт' },
  'Confirm dentist paperwork': { zh: '确认牙医文件', ru: 'Проверить документы стоматолога' },
  'Accepted': { zh: '已接受', ru: 'Принято' },
  'Requested': { zh: '已请求', ru: 'Запрошено' },
  'Family group chat': { zh: '家庭群聊', ru: 'Семейный чат' },
  'CareLoop is listening for action items': { zh: 'CareLoop 会识别需要行动的事项', ru: 'CareLoop отслеживает действия' },
  'CareLoop pinned': { zh: 'CareLoop 置顶', ru: 'CareLoop закрепил' },
  'Plans': { zh: '方案', ru: 'Тарифы' },
  'Start free. Upgrade when your family needs more support.': {
    zh: '免费开始。当家人需要更多支持时再升级。',
    ru: 'Начните бесплатно. Обновитесь, когда семье потребуется больше поддержки.',
  },
  'Free': { zh: '免费版', ru: 'Бесплатно' },
  'Premium': { zh: '高级版', ru: 'Премиум' },
  'For one family getting organized with starter limits.': {
    zh: '适合一个家庭开始整理照护事项，有基础限制。',
    ru: 'Для одной семьи, которая начинает организовывать уход, с базовыми лимитами.',
  },
  'For families that want CareLoop to handle more coordination automatically.': {
    zh: '适合希望 CareLoop 自动处理更多协调工作的家庭。',
    ru: 'Для семей, которым нужна более автоматическая координация CareLoop.',
  },
  'Private care circle': { zh: '私人照护圈', ru: 'Приватный круг заботы' },
  'Up to 5 shared tasks total': { zh: '最多 5 个共享任务', ru: 'До 5 общих задач' },
  'Appointments and family notes': { zh: '预约和家庭笔记', ru: 'Встречи и семейные заметки' },
  '5 CareLoop Companion AI updates per day': { zh: '每天 5 条 CareLoop 陪伴助手更新', ru: '5 AI-обновлений CareLoop Companion в день' },
  'Unlimited shared tasks': { zh: '无限共享任务', ru: 'Неограниченные общие задачи' },
  'Unlimited CareLoop Companion AI updates': { zh: '无限 CareLoop 陪伴助手更新', ru: 'Неограниченные AI-обновления CareLoop Companion' },
  'Automatic AI task creation and assignment': { zh: 'AI 自动创建并分配任务', ru: 'Автоматическое создание и назначение задач AI' },
  'Document summaries and organized follow-ups': { zh: '文件总结和后续事项整理', ru: 'Сводки документов и организованные дальнейшие действия' },
  'Use free web app': { zh: '使用免费网页版', ru: 'Открыть бесплатную веб-версию' },
  'Built for real family logistics': { zh: '为真实家庭照护协作而建', ru: 'Создано для реальной семейной координации' },
  'Less chasing updates. More confidence that care is covered.': {
    zh: '少追问进度，多一点安心。',
    ru: 'Меньше поисков обновлений. Больше уверенности, что забота покрыта.',
  },
  'Shared care schedule': { zh: '共享照护日程', ru: 'Общий график ухода' },
  'AI care summaries': { zh: 'AI 照护总结', ru: 'AI-сводки ухода' },
  'Family coordination': { zh: '家庭协调', ru: 'Семейная координация' },
  'CareLoop updates': { zh: 'CareLoop 更新', ru: 'Обновления CareLoop' },
  'Join the newsletter': { zh: '订阅邮件更新', ru: 'Подписаться на новости' },
  'Sign up': { zh: '注册订阅', ru: 'Подписаться' },
  'Connect': { zh: '联系我们', ru: 'Связаться' },
  'Follow CareLoop': { zh: '关注 CareLoop', ru: 'Следите за CareLoop' },
  'Email': { zh: '邮箱', ru: 'Email' },
  'Instagram': { zh: 'Instagram', ru: 'Instagram' },
  'Facebook': { zh: 'Facebook', ru: 'Facebook' },
  'Privacy Policy': { zh: '隐私政策', ru: 'Политика конфиденциальности' },
  'Terms of Service': { zh: '服务条款', ru: 'Условия использования' },
  'Cookie preferences': { zh: 'Cookie 偏好', ru: 'Настройки cookie' },
  'Reject': { zh: '拒绝', ru: 'Отклонить' },
  'Accept': { zh: '接受', ru: 'Принять' },
  'Back': { zh: '返回', ru: 'Назад' },
  'Login': { zh: '登录', ru: 'Войти' },
  'Create Account': { zh: '创建账户', ru: 'Создать аккаунт' },
  'Welcome Back': { zh: '欢迎回来', ru: 'С возвращением' },
  'Join CareLoop': { zh: '加入 CareLoop', ru: 'Присоединиться к CareLoop' },
  'Email Address': { zh: '邮箱地址', ru: 'Email' },
  'Password': { zh: '密码', ru: 'Пароль' },
  'Full Name': { zh: '姓名', ru: 'Полное имя' },
  'I am a...': { zh: '我是...', ru: 'Я...' },
  'Family Caregiver': { zh: '家庭照护者', ru: 'Семейный помощник' },
  'Professional Caregiver': { zh: '专业照护者', ru: 'Профессиональный помощник' },
  'Older Adult': { zh: '长辈', ru: 'Пожилой взрослый' },
  'Observer': { zh: '观察者', ru: 'Наблюдатель' },
  'Care Circle Name': { zh: '照护圈名称', ru: 'Название круга заботы' },
  'Create Care Circle': { zh: '创建照护圈', ru: 'Создать круг заботы' },
  'Join Care Circle': { zh: '加入照护圈', ru: 'Войти в круг заботы' },
  'Invitation Join Code': { zh: '邀请码', ru: 'Код приглашения' },
  'Older-adult profile': { zh: '长辈资料', ru: 'Профиль пожилого взрослого' },
  'Display Name': { zh: '显示名称', ru: 'Отображаемое имя' },
  'Age': { zh: '年龄', ru: 'Возраст' },
  'Preferences': { zh: '偏好', ru: 'Предпочтения' },
  'Demo Support Notes': { zh: '演示支持备注', ru: 'Демо-заметки поддержки' },
  'Finish setup': { zh: '完成设置', ru: 'Завершить настройку' },
  'Saving...': { zh: '正在保存...', ru: 'Сохранение...' },
  'Creating...': { zh: '正在创建...', ru: 'Создание...' },
  'Joining...': { zh: '正在加入...', ru: 'Вход...' },
  'Family & Settings': { zh: '家庭与设置', ru: 'Семья и настройки' },
  'Switch': { zh: '切换', ru: 'Сменить' },
  'Synchronizing...': { zh: '正在同步...', ru: 'Синхронизация...' },
  'Pinned for everyone': { zh: '所有人可见的置顶信息', ru: 'Закреплено для всех' },
  'Shared essentials the whole care circle can edit.': { zh: '整个照护圈都可以编辑的重要信息。', ru: 'Важная информация, которую может редактировать весь круг заботы.' },
  'Important family reminders will appear here.': { zh: '重要家庭提醒会显示在这里。', ru: 'Здесь появятся важные семейные напоминания.' },
  'Save pinned info': { zh: '保存置顶信息', ru: 'Сохранить закрепленное' },
  'AI watching': { zh: 'AI 正在关注', ru: 'AI следит' },
  'Message the family...': { zh: '给家人发消息...', ru: 'Напишите семье...' },
  'Send': { zh: '发送', ru: 'Отправить' },
  'No family messages yet.': { zh: '还没有家庭消息。', ru: 'Семейных сообщений пока нет.' },
  'Shared Appointment Calendar': { zh: '共享预约日历', ru: 'Общий календарь встреч' },
  'Show calendars': { zh: '显示日历', ru: 'Показать календари' },
  'Schedule Clinic Visit': { zh: '安排门诊预约', ru: 'Запланировать визит' },
  'Save Appointment': { zh: '保存预约', ru: 'Сохранить встречу' },
  'Mark Unavailable': { zh: '标记不可用时间', ru: 'Отметить недоступность' },
  'Save unavailable time': { zh: '保存不可用时间', ru: 'Сохранить недоступность' },
  'Keep medications, appointments, rides, and daily tasks visible to everyone helping out.': {
    zh: '让所有帮忙的人都能看到用药、预约、接送和每日任务。',
    ru: 'Держите лекарства, встречи, поездки и ежедневные задачи видимыми для всех, кто помогает.',
    ko: '도움을 주는 모두가 약, 예약, 이동, 일일 작업을 볼 수 있게 합니다.',
    tr: 'İlaçları, randevuları, ulaşımı ve günlük görevleri yardım eden herkes için görünür tutar.',
    ar: 'اجعل الأدوية والمواعيد والمشاوير والمهام اليومية واضحة لكل من يساعد.',
    kk: 'Дәрілерді, кездесулерді, жол жүруді және күнделікті тапсырмаларды көмектесетіндердің бәріне көрінетін етеді.',
  },
  'Turn check-ins and documents into concise updates that help families act sooner.': {
    zh: '把问候记录和文件变成简洁更新，帮助家人更快行动。',
    ru: 'Преобразует проверки и документы в краткие обновления, чтобы семья могла быстрее действовать.',
    ko: '체크인과 문서를 가족이 더 빨리 행동할 수 있는 간결한 업데이트로 바꿉니다.',
    tr: 'Kontrolleri ve belgeleri ailelerin daha hızlı harekete geçmesine yardımcı olan kısa güncellemelere dönüştürür.',
    ar: 'يحوّل الاطمئنانات والمستندات إلى تحديثات موجزة تساعد العائلة على التصرف بسرعة.',
    kk: 'Хабарласулар мен құжаттарды отбасы тез әрекет ететін қысқа жаңартуларға айналдырады.',
  },
  'Give caregivers, older adults, and observers one calm place to stay in sync.': {
    zh: '给照护者、长辈和观察者一个安静清晰的同步空间。',
    ru: 'Дает помощникам, пожилым взрослым и наблюдателям спокойное место для синхронизации.',
    ko: '돌봄 제공자, 어르신, 관찰자가 함께 맞춰 갈 수 있는 차분한 공간을 제공합니다.',
    tr: 'Bakıcılar, yaşlı yetişkinler ve gözlemciler için uyum içinde kalacak sakin bir alan sağlar.',
    ar: 'يوفر لمقدمي الرعاية وكبار السن والمراقبين مكانًا هادئًا للبقاء متزامنين.',
    kk: 'Күтушілерге, егде адамдарға және бақылаушыларға үйлесімді болу үшін тыныш бір орын береді.',
  },
  'Get product updates, caregiving coordination tips, and early access notes as CareLoop grows.': {
    zh: '获取产品更新、照护协调技巧和 CareLoop 成长中的抢先体验消息。',
    ru: 'Получайте новости продукта, советы по координации ухода и заметки раннего доступа по мере развития CareLoop.',
    ko: 'CareLoop가 성장하는 동안 제품 업데이트, 돌봄 조율 팁, 조기 접근 소식을 받아보세요.',
    tr: 'CareLoop büyürken ürün güncellemeleri, bakım koordinasyonu ipuçları ve erken erişim notları alın.',
    ar: 'احصل على تحديثات المنتج ونصائح تنسيق الرعاية وملاحظات الوصول المبكر مع نمو CareLoop.',
    kk: 'CareLoop дамыған сайын өнім жаңартуларын, күтімді үйлестіру кеңестерін және ерте қолжетімділік жаңалықтарын алыңыз.',
  },
  'Unlimited tasks · Unlimited AI updates': {
    zh: '无限任务 · 无限 AI 更新',
    ru: 'Неограниченные задачи · Неограниченные AI-обновления',
    ko: '무제한 작업 · 무제한 AI 업데이트',
    tr: 'Sınırsız görev · Sınırsız AI güncellemesi',
    ar: 'مهام غير محدودة · تحديثات AI غير محدودة',
    kk: 'Шексіз тапсырмалар · Шексіз AI жаңартулары',
  },
  'Unlimited tasks': { zh: '无限任务', ru: 'Неограниченные задачи', ko: '무제한 작업', tr: 'Sınırsız görev', ar: 'مهام غير محدودة', kk: 'Шексіз тапсырмалар' },
  'Unlimited AI updates': { zh: '无限 AI 更新', ru: 'Неограниченные AI-обновления', ko: '무제한 AI 업데이트', tr: 'Sınırsız AI güncellemesi', ar: 'تحديثات AI غير محدودة', kk: 'Шексіз AI жаңартулары' },
  'is on CareLoop': { zh: '正在使用 CareLoop', ru: 'использует CareLoop', ko: 'CareLoop 사용 중', tr: 'CareLoop kullanıyor', ar: 'يستخدم CareLoop', kk: 'CareLoop қолдануда' },
  'Free plan': { zh: '免费版', ru: 'Бесплатный тариф', ko: '무료 플랜', tr: 'Ücretsiz plan', ar: 'الخطة المجانية', kk: 'Тегін жоспар' },
  'AI updates today': { zh: '今日 AI 更新', ru: 'AI-обновлений сегодня', ko: '오늘 AI 업데이트', tr: 'bugünkü AI güncellemeleri', ar: 'تحديثات AI اليوم', kk: 'бүгінгі AI жаңартулары' },
  'tasks': { zh: '任务', ru: 'задач', ko: '작업', tr: 'görev', ar: 'مهام', kk: 'тапсырма' },
  'Upgrade to Premium': { zh: '升级到高级版', ru: 'Перейти на Премиум', ko: '프리미엄으로 업그레이드', tr: 'Premium’a yükselt', ar: 'الترقية إلى Premium', kk: 'Premium-ға жаңарту' },
  'Overview': { zh: '概览', ru: 'Обзор', ko: '개요', tr: 'Genel bakış', ar: 'نظرة عامة', kk: 'Шолу' },
  'Meds': { zh: '用药', ru: 'Лекарства', ko: '약', tr: 'İlaçlar', ar: 'الأدوية', kk: 'Дәрілер' },
  'Sync Logs': { zh: '同步记录', ru: 'Синхронизировать', ko: '기록 동기화', tr: 'Kayıtları eşitle', ar: 'مزامنة السجلات', kk: 'Журналдарды синхрондау' },
  'Family:': { zh: '家庭：', ru: 'Семья:', ko: '가족:', tr: 'Aile:', ar: 'العائلة:', kk: 'Отбасы:' },
  'Elder': { zh: '长辈', ru: 'Пожилой', ko: '어르신', tr: 'Yaşlı', ar: 'كبير السن', kk: 'Егде адам' },
  'Caregiver': { zh: '照护者', ru: 'Помощник', ko: '돌봄 제공자', tr: 'Bakıcı', ar: 'مقدم رعاية', kk: 'Күтуші' },
  'Primary Caregiver': { zh: '主要照护者', ru: 'Основной помощник', ko: '주 돌봄 제공자', tr: 'Ana bakıcı', ar: 'مقدم الرعاية الأساسي', kk: 'Негізгі күтуші' },
  'Family Member Observer': { zh: '家庭观察者', ru: 'Наблюдатель семьи', ko: '가족 관찰자', tr: 'Aile gözlemcisi', ar: 'مراقب من العائلة', kk: 'Отбасы бақылаушысы' },
  'Caregiver Daily Care Summary': { zh: '照护者每日总结', ru: 'Ежедневная сводка ухода для помощника', ko: '돌봄 제공자 일일 요약', tr: 'Bakıcı günlük bakım özeti', ar: 'ملخص الرعاية اليومي لمقدم الرعاية', kk: 'Күтушінің күнделікті күтім қорытындысы' },
  'Elder Daily Wellbeing Snapshot': { zh: '长辈每日状态快照', ru: 'Ежедневный снимок самочувствия пожилого', ko: '어르신 일일 안부 요약', tr: 'Yaşlı günlük iyilik hali özeti', ar: 'لمحة يومية عن حالة كبير السن', kk: 'Егде адамның күнделікті әл-ауқат көрінісі' },
  'CareLoop Companion Check-In': { zh: 'CareLoop 陪伴助手问候', ru: 'Проверка CareLoop Companion', ko: 'CareLoop Companion 체크인', tr: 'CareLoop Companion kontrolü', ar: 'اطمئنان CareLoop Companion', kk: 'CareLoop Companion хабарласуы' },
  'Generate AI Summary': { zh: '生成 AI 总结', ru: 'Создать AI-сводку', ko: 'AI 요약 생성', tr: 'AI özeti oluştur', ar: 'إنشاء ملخص AI', kk: 'AI қорытындысын жасау' },
  'Summarizing...': { zh: '正在总结...', ru: 'Создание сводки...', ko: '요약 중...', tr: 'Özetleniyor...', ar: 'جارٍ التلخيص...', kk: 'Қорытындылануда...' },
  'No Care Summaries Generated Yet': { zh: '还没有生成照护总结', ru: 'Сводки ухода еще не созданы', ko: '아직 돌봄 요약이 없습니다', tr: 'Henüz bakım özeti oluşturulmadı', ar: 'لم يتم إنشاء ملخصات رعاية بعد', kk: 'Күтім қорытындылары әлі жасалмады' },
  'Upcoming Medications': { zh: '即将用药', ru: 'Предстоящие лекарства', ko: '다가오는 복약', tr: 'Yaklaşan ilaçlar', ar: 'الأدوية القادمة', kk: 'Алдағы дәрілер' },
  'View Tracker': { zh: '查看追踪器', ru: 'Открыть трекер', ko: '추적기 보기', tr: 'Takipçiyi görüntüle', ar: 'عرض المتتبع', kk: 'Бақылағышты көру' },
  'My Upcoming Appointments': { zh: '我的即将预约', ru: 'Мои предстоящие встречи', ko: '내 예정 예약', tr: 'Yaklaşan randevularım', ar: 'مواعيدي القادمة', kk: 'Менің алдағы кездесулерім' },
  'View Calendar': { zh: '查看日历', ru: 'Открыть календарь', ko: '캘린더 보기', tr: 'Takvimi görüntüle', ar: 'عرض التقويم', kk: 'Күнтізбені көру' },
  'Assigned to you': { zh: '分配给你', ru: 'Назначено вам', ko: '나에게 배정됨', tr: 'Size atandı', ar: 'مُسند إليك', kk: 'Сізге тағайындалды' },
};

Object.assign(translations, {
  'CareLoop': { zh: 'CareLoop', ru: 'CareLoop', ko: 'CareLoop', tr: 'CareLoop', ar: 'CareLoop', kk: 'CareLoop' },
  'Care for one parent, coordinated by the whole family': {
    zh: '照护一位长辈，全家一起协调',
    ru: 'Забота о родителе, которую координирует вся семья',
    ko: '한 분의 부모님을 온 가족이 함께 돌봅니다',
    tr: 'Bir ebeveyn için bakım, tüm aileyle koordine edilir',
    ar: 'رعاية أحد الوالدين بتنسيق من العائلة كلها',
    kk: 'Бір ата-анаға күтім, бүкіл отбасы бірге үйлестіреді',
  },
  'A shared workspace for families caring for an aging parent, with tasks, appointments, reminders, notes, and care updates in one place.': {
    zh: '给照护年迈父母的家庭使用的共享空间，把任务、预约、提醒、笔记和照护更新放在同一个地方。',
    ru: 'Общее пространство для семей, которые заботятся о пожилом родителе: задачи, встречи, напоминания, заметки и обновления ухода в одном месте.',
    ko: '나이 드신 부모님을 돌보는 가족을 위한 공동 공간입니다. 작업, 예약, 알림, 메모, 돌봄 업데이트를 한곳에서 관리합니다.',
    tr: 'Yaşlanan ebeveynine bakan aileler için ortak bir çalışma alanı: görevler, randevular, hatırlatmalar, notlar ve bakım güncellemeleri tek yerde.',
    ar: 'مساحة مشتركة للعائلات التي تعتني بوالد أو والدة مسنة، تجمع المهام والمواعيد والتذكيرات والملاحظات وتحديثات الرعاية في مكان واحد.',
    kk: 'Қартайған ата-анасына қарайтын отбасыларға арналған ортақ кеңістік: тапсырмалар, кездесулер, еске салғыштар, жазбалар және күтім жаңартулары бір жерде.',
  },
  'Download app': { zh: '下载应用', ru: 'Скачать приложение', ko: '앱 다운로드', tr: 'Uygulamayı indir', ar: 'تنزيل التطبيق', kk: 'Қолданбаны жүктеу' },
  'Use web app': { zh: '使用网页版', ru: 'Открыть веб-версию', ko: '웹 앱 사용', tr: 'Web uygulamasını kullan', ar: 'استخدام تطبيق الويب', kk: 'Веб-қолданбаны ашу' },
  'Try the product story': { zh: '体验产品流程', ru: 'Посмотрите, как это работает', ko: '제품 흐름 살펴보기', tr: 'Ürünün nasıl çalıştığını görün', ar: 'جرّب تجربة المنتج', kk: 'Өнімнің қалай жұмыс істейтінін көріңіз' },
  'A tiny interactive tour of the real CareLoop flow.': {
    zh: '一个简短可互动的 CareLoop 真实流程预览。',
    ru: 'Короткий интерактивный обзор реального процесса CareLoop.',
    ko: '실제 CareLoop 흐름을 짧게 체험해 보세요.',
    tr: 'Gerçek CareLoop akışının kısa ve etkileşimli bir turu.',
    ar: 'جولة تفاعلية قصيرة توضّح طريقة عمل CareLoop الحقيقية.',
    kk: 'CareLoop жұмысының қысқа интерактивті көрінісі.',
  },
  'Click through the parts families actually use: the elder check-in, care hub, shared calendar, and group chat.': {
    zh: '点击查看家人真正会用到的部分：长辈问候、照护中心、共享日历和家庭群聊。',
    ru: 'Переключайтесь между тем, чем семья реально пользуется: проверка самочувствия, центр ухода, общий календарь и семейный чат.',
    ko: '가족이 실제로 쓰는 어르신 체크인, 케어 허브, 공유 캘린더, 가족 채팅을 눌러 보세요.',
    tr: 'Ailelerin gerçekten kullandığı bölümlere göz atın: yaşlı kontrolü, bakım merkezi, ortak takvim ve aile sohbeti.',
    ar: 'تنقّل بين الأجزاء التي تستخدمها العائلة فعلًا: الاطمئنان على كبير السن، مركز الرعاية، التقويم المشترك، والدردشة العائلية.',
    kk: 'Отбасы нақты қолданатын бөлімдерді көріңіз: егде адаммен хабарласу, күтім орталығы, ортақ күнтізбе және отбасылық чат.',
  },
  'Plans': { zh: '方案', ru: 'Тарифы', ko: '요금제', tr: 'Planlar', ar: 'الخطط', kk: 'Жоспарлар' },
  'Start free. Upgrade when your family needs more support.': {
    zh: '先免费开始。家人需要更多支持时再升级。',
    ru: 'Начните бесплатно. Обновитесь, когда семье понадобится больше поддержки.',
    ko: '무료로 시작하고, 가족에게 더 많은 지원이 필요할 때 업그레이드하세요.',
    tr: 'Ücretsiz başlayın. Aileniz daha fazla desteğe ihtiyaç duyduğunda yükseltin.',
    ar: 'ابدأ مجانًا. قم بالترقية عندما تحتاج عائلتك إلى دعم أكبر.',
    kk: 'Тегін бастаңыз. Отбасыңызға көбірек қолдау керек болғанда жаңартыңыз.',
  },
  'Free': { zh: '免费版', ru: 'Бесплатно', ko: '무료', tr: 'Ücretsiz', ar: 'مجاني', kk: 'Тегін' },
  'Premium': { zh: '高级版', ru: 'Премиум', ko: '프리미엄', tr: 'Premium', ar: 'Premium', kk: 'Premium' },
  'Private care circle': { zh: '私人照护圈', ru: 'Приватный круг заботы', ko: '비공개 돌봄 그룹', tr: 'Özel bakım çevresi', ar: 'دائرة رعاية خاصة', kk: 'Жеке күтім тобы' },
  'Up to 5 shared tasks total': { zh: '最多 5 个共享任务', ru: 'До 5 общих задач', ko: '공유 작업 최대 5개', tr: 'Toplam en fazla 5 ortak görev', ar: 'حتى 5 مهام مشتركة إجمالًا', kk: 'Барлығы 5 ортақ тапсырмаға дейін' },
  'Appointments and family notes': { zh: '预约和家庭笔记', ru: 'Встречи и семейные заметки', ko: '예약과 가족 메모', tr: 'Randevular ve aile notları', ar: 'المواعيد وملاحظات العائلة', kk: 'Кездесулер және отбасы жазбалары' },
  '5 CareLoop Companion AI updates per day': { zh: '每天 5 条 CareLoop 陪伴助手更新', ru: '5 AI-обновлений CareLoop Companion в день', ko: '하루 5개의 CareLoop Companion AI 업데이트', tr: 'Günde 5 CareLoop Companion AI güncellemesi', ar: '5 تحديثات AI من CareLoop Companion يوميًا', kk: 'Күніне 5 CareLoop Companion AI жаңартуы' },
  'Unlimited shared tasks': { zh: '无限共享任务', ru: 'Неограниченные общие задачи', ko: '공유 작업 무제한', tr: 'Sınırsız ortak görev', ar: 'مهام مشتركة غير محدودة', kk: 'Шексіз ортақ тапсырмалар' },
  'Unlimited CareLoop Companion AI updates': { zh: '无限 CareLoop 陪伴助手更新', ru: 'Неограниченные AI-обновления CareLoop Companion', ko: 'CareLoop Companion AI 업데이트 무제한', tr: 'Sınırsız CareLoop Companion AI güncellemesi', ar: 'تحديثات CareLoop Companion AI غير محدودة', kk: 'Шексіз CareLoop Companion AI жаңартулары' },
  'Automatic AI task creation and assignment': { zh: 'AI 自动创建并分配任务', ru: 'Автоматическое создание и назначение задач AI', ko: 'AI가 작업을 자동 생성하고 배정', tr: 'AI ile otomatik görev oluşturma ve atama', ar: 'إنشاء المهام وتعيينها تلقائيًا بالذكاء الاصطناعي', kk: 'AI арқылы тапсырмаларды автоматты жасау және тағайындау' },
  'Document summaries and organized follow-ups': { zh: '文件总结和后续事项整理', ru: 'Сводки документов и дальнейшие действия', ko: '문서 요약과 후속 조치 정리', tr: 'Belge özetleri ve düzenli takipler', ar: 'ملخصات المستندات وتنظيم المتابعة', kk: 'Құжат қорытындылары және реттелген кейінгі әрекеттер' },
  'Use free web app': { zh: '使用免费网页版', ru: 'Открыть бесплатную веб-версию', ko: '무료 웹 앱 사용', tr: 'Ücretsiz web uygulamasını kullan', ar: 'استخدم تطبيق الويب المجاني', kk: 'Тегін веб-қолданбаны пайдалану' },
  'Built for real family logistics': { zh: '为真实家庭照护协作而建', ru: 'Создано для реальной семейной координации', ko: '실제 가족 돌봄 조율을 위해 설계됨', tr: 'Gerçek aile koordinasyonu için tasarlandı', ar: 'مصمم لتنسيق الرعاية العائلية الحقيقي', kk: 'Нақты отбасылық үйлестіруге арналған' },
  'Less chasing updates. More confidence that care is covered.': {
    zh: '少追问进度，多一点安心。',
    ru: 'Меньше поисков обновлений. Больше уверенности, что забота не упущена.',
    ko: '업데이트를 쫓아다닐 필요는 줄고, 돌봄이 되고 있다는 확신은 커집니다.',
    tr: 'Daha az haber peşinde koşma. Bakımın takip edildiğine daha fazla güven.',
    ar: 'أسئلة أقل عن آخر المستجدات، وطمأنينة أكبر بأن الرعاية مغطاة.',
    kk: 'Жаңартуларды қуалау азаяды. Күтім қамтылғанына сенім артады.',
  },
  'Shared care schedule': { zh: '共享照护日程', ru: 'Общий график ухода', ko: '공유 돌봄 일정', tr: 'Ortak bakım takvimi', ar: 'جدول رعاية مشترك', kk: 'Ортақ күтім кестесі' },
  'AI care summaries': { zh: 'AI 照护总结', ru: 'AI-сводки ухода', ko: 'AI 돌봄 요약', tr: 'AI bakım özetleri', ar: 'ملخصات رعاية بالذكاء الاصطناعي', kk: 'AI күтім қорытындылары' },
  'Family coordination': { zh: '家庭协调', ru: 'Семейная координация', ko: '가족 조율', tr: 'Aile koordinasyonu', ar: 'تنسيق العائلة', kk: 'Отбасылық үйлестіру' },
  'Keep medications, appointments, rides, and daily tasks visible to everyone helping out.': {
    zh: '让所有帮忙的人都能看到用药、预约、接送和每日任务。',
    ru: 'Лекарства, встречи, поездки и ежедневные задачи видны всем, кто помогает.',
    ko: '도움을 주는 모두가 약, 예약, 이동, 일일 작업을 볼 수 있게 합니다.',
    tr: 'İlaçlar, randevular, ulaşım ve günlük görevler yardım eden herkes tarafından görülebilir.',
    ar: 'اجعل الأدوية والمواعيد والمشاوير والمهام اليومية واضحة لكل من يساعد.',
    kk: 'Дәрілер, кездесулер, жол жүру және күнделікті тапсырмалар көмектесетіндердің бәріне көрінеді.',
  },
  'Turn check-ins and documents into concise updates that help families act sooner.': {
    zh: '把问候记录和文件变成简洁更新，帮助家人更快行动。',
    ru: 'Преобразует проверки и документы в краткие обновления, чтобы семья быстрее действовала.',
    ko: '체크인과 문서를 가족이 더 빨리 움직일 수 있는 간결한 업데이트로 바꿉니다.',
    tr: 'Kontrolleri ve belgeleri ailelerin daha hızlı harekete geçmesine yardımcı olan kısa güncellemelere dönüştürür.',
    ar: 'يحوّل الاطمئنانات والمستندات إلى تحديثات موجزة تساعد العائلة على التصرف بسرعة.',
    kk: 'Хабарласулар мен құжаттарды отбасы тез әрекет ететін қысқа жаңартуларға айналдырады.',
  },
  'Give caregivers, older adults, and observers one calm place to stay in sync.': {
    zh: '给照护者、长辈和观察者一个安静清晰的同步空间。',
    ru: 'Одно спокойное место, где помощники, пожилые взрослые и наблюдатели остаются на связи.',
    ko: '돌봄 제공자, 어르신, 관찰자가 함께 맞춰 갈 수 있는 차분한 공간을 제공합니다.',
    tr: 'Bakıcılar, yaşlı yetişkinler ve gözlemciler için uyum içinde kalacak sakin bir alan sağlar.',
    ar: 'يوفر لمقدمي الرعاية وكبار السن والمراقبين مكانًا هادئًا للبقاء متزامنين.',
    kk: 'Күтушілерге, егде адамдарға және бақылаушыларға үйлесімді болу үшін тыныш бір орын береді.',
  },
  'CareLoop updates': { zh: 'CareLoop 更新', ru: 'Обновления CareLoop', ko: 'CareLoop 소식', tr: 'CareLoop güncellemeleri', ar: 'تحديثات CareLoop', kk: 'CareLoop жаңартулары' },
  'Join the newsletter': { zh: '订阅邮件更新', ru: 'Подписаться на новости', ko: '뉴스레터 구독', tr: 'Bültene katıl', ar: 'اشترك في النشرة', kk: 'Жаңалықтарға жазылу' },
  'Get product updates, caregiving coordination tips, and early access notes as CareLoop grows.': {
    zh: '获取产品更新、照护协调技巧和 CareLoop 成长中的抢先体验消息。',
    ru: 'Получайте новости продукта, советы по координации ухода и заметки раннего доступа по мере развития CareLoop.',
    ko: 'CareLoop가 성장하는 동안 제품 업데이트, 돌봄 조율 팁, 조기 접근 소식을 받아보세요.',
    tr: 'CareLoop büyürken ürün güncellemeleri, bakım koordinasyonu ipuçları ve erken erişim notları alın.',
    ar: 'احصل على تحديثات المنتج ونصائح تنسيق الرعاية وملاحظات الوصول المبكر مع نمو CareLoop.',
    kk: 'CareLoop дамыған сайын өнім жаңартуларын, күтімді үйлестіру кеңестерін және ерте қолжетімділік жаңалықтарын алыңыз.',
  },
  'Sign up': { zh: '注册订阅', ru: 'Подписаться', ko: '가입하기', tr: 'Kaydol', ar: 'اشترك', kk: 'Жазылу' },
  'Connect': { zh: '联系我们', ru: 'Связаться', ko: '연결하기', tr: 'Bağlantılar', ar: 'تواصل', kk: 'Байланыс' },
  'Follow CareLoop': { zh: '关注 CareLoop', ru: 'Следите за CareLoop', ko: 'CareLoop 팔로우', tr: 'CareLoop’u takip edin', ar: 'تابع CareLoop', kk: 'CareLoop-ты бақылаңыз' },
  'Cookie preferences': { zh: 'Cookie 偏好', ru: 'Настройки cookie', ko: '쿠키 설정', tr: 'Çerez tercihleri', ar: 'تفضيلات ملفات تعريف الارتباط', kk: 'Cookie баптаулары' },
  'Reject': { zh: '拒绝', ru: 'Отклонить', ko: '거부', tr: 'Reddet', ar: 'رفض', kk: 'Қабылдамау' },
  'Accept': { zh: '接受', ru: 'Принять', ko: '동의', tr: 'Kabul et', ar: 'قبول', kk: 'Қабылдау' },
  'Booting CareLoop Workspace...': { zh: '正在启动 CareLoop 工作区...', ru: 'Запускаем рабочее пространство CareLoop...', ko: 'CareLoop 작업 공간을 여는 중...', tr: 'CareLoop çalışma alanı açılıyor...', ar: 'جارٍ تشغيل مساحة CareLoop...', kk: 'CareLoop жұмыс кеңістігі іске қосылуда...' },
  'Friendly Check-In': { zh: '友好问候', ru: 'Дружеская проверка', ko: '따뜻한 체크인', tr: 'Nazik kontrol', ar: 'اطمئنان لطيف', kk: 'Жылы хабарласу' },
  'Note Organizer': { zh: '笔记整理器', ru: 'Органайзер заметок', ko: '메모 정리', tr: 'Not düzenleyici', ar: 'منظم الملاحظات', kk: 'Жазба реттеуші' },
  'Tab not found': { zh: '找不到页面', ru: 'Вкладка не найдена', ko: '탭을 찾을 수 없습니다', tr: 'Sekme bulunamadı', ar: 'لم يتم العثور على التبويب', kk: 'Қойынды табылмады' },
  'Go to CareLoop landing page': { zh: '返回 CareLoop 主页', ru: 'Перейти на главную страницу CareLoop', ko: 'CareLoop 랜딩 페이지로 이동', tr: 'CareLoop açılış sayfasına git', ar: 'الذهاب إلى صفحة CareLoop الرئيسية', kk: 'CareLoop басты бетіне өту' },
  'Family:': { zh: '家庭：', ru: 'Семья:', ko: '가족:', tr: 'Aile:', ar: 'العائلة:', kk: 'Отбасы:' },
  'Switch or Logout': { zh: '切换或退出', ru: 'Сменить или выйти', ko: '전환 또는 로그아웃', tr: 'Değiştir veya çıkış yap', ar: 'تبديل أو تسجيل خروج', kk: 'Ауыстыру немесе шығу' },
  'Switch': { zh: '切换', ru: 'Сменить', ko: '전환', tr: 'Değiştir', ar: 'تبديل', kk: 'Ауыстыру' },
  'Synchronizing...': { zh: '正在同步...', ru: 'Синхронизация...', ko: '동기화 중...', tr: 'Eşitleniyor...', ar: 'جارٍ المزامنة...', kk: 'Синхрондалуда...' },
  'Overview': { zh: '概览', ru: 'Обзор', ko: '개요', tr: 'Genel bakış', ar: 'نظرة عامة', kk: 'Шолу' },
  'Meds': { zh: '用药', ru: 'Лекарства', ko: '약', tr: 'İlaçlar', ar: 'الأدوية', kk: 'Дәрілер' },
  'Hello,': { zh: '你好，', ru: 'Здравствуйте,', ko: '안녕하세요,', tr: 'Merhaba,', ar: 'مرحبًا،', kk: 'Сәлем,' },
  'CareLoop Companion is your warm helper. Reach out anytime with text or voice!': {
    zh: 'CareLoop 陪伴助手会温柔地帮你。你可以随时用文字或语音说话。',
    ru: 'CareLoop Companion — ваш теплый помощник. Пишите или говорите в любое время.',
    ko: 'CareLoop Companion은 따뜻한 도우미입니다. 언제든 문자나 음성으로 이야기하세요.',
    tr: 'CareLoop Companion sıcak bir yardımcıdır. İstediğiniz zaman yazı veya sesle ulaşın.',
    ar: 'CareLoop Companion مساعد ودود لك. يمكنك التواصل في أي وقت بالصوت أو النص.',
    kk: 'CareLoop Companion — жылы көмекшіңіз. Кез келген уақытта мәтінмен не дауыспен хабарласыңыз.',
  },
  'CareLoop assists your family': { zh: 'CareLoop 会帮助你的家庭', ru: 'CareLoop помогает вашей семье', ko: 'CareLoop는 가족을 돕습니다', tr: 'CareLoop ailenize yardımcı olur', ar: 'يساعد CareLoop عائلتك', kk: 'CareLoop отбасыңызға көмектеседі' },
  'Sync Logs': { zh: '同步记录', ru: 'Синхронизировать', ko: '기록 동기화', tr: 'Kayıtları eşitle', ar: 'مزامنة السجلات', kk: 'Журналдарды синхрондау' },
  'is on CareLoop': { zh: '正在使用 CareLoop', ru: 'использует CareLoop', ko: 'CareLoop 사용 중', tr: 'CareLoop kullanıyor', ar: 'يستخدم CareLoop', kk: 'CareLoop қолдануда' },
  'Free plan': { zh: '免费版', ru: 'Бесплатный тариф', ko: '무료 플랜', tr: 'Ücretsiz plan', ar: 'الخطة المجانية', kk: 'Тегін жоспар' },
  'Unlimited tasks': { zh: '无限任务', ru: 'Неограниченные задачи', ko: '무제한 작업', tr: 'Sınırsız görev', ar: 'مهام غير محدودة', kk: 'Шексіз тапсырмалар' },
  'Unlimited AI updates': { zh: '无限 AI 更新', ru: 'Неограниченные AI-обновления', ko: '무제한 AI 업데이트', tr: 'Sınırsız AI güncellemesi', ar: 'تحديثات AI غير محدودة', kk: 'Шексіз AI жаңартулары' },
  'AI updates today': { zh: '今日 AI 更新', ru: 'AI-обновлений сегодня', ko: '오늘 AI 업데이트', tr: 'bugünkü AI güncellemeleri', ar: 'تحديثات AI اليوم', kk: 'бүгінгі AI жаңартулары' },
  'tasks': { zh: '任务', ru: 'задач', ko: '작업', tr: 'görev', ar: 'مهام', kk: 'тапсырма' },
  'Upgrade to Premium': { zh: '升级到高级版', ru: 'Перейти на Премиум', ko: '프리미엄으로 업그레이드', tr: 'Premium’a yükselt', ar: 'الترقية إلى Premium', kk: 'Premium-ға жаңарту' },
  'Shared Caregiving Responsibilities': { zh: '共享照护任务', ru: 'Общие обязанности ухода', ko: '공유 돌봄 책임', tr: 'Ortak bakım görevleri', ar: 'مسؤوليات الرعاية المشتركة', kk: 'Ортақ күтім міндеттері' },
  'Everyone in the family group can see and volunteer for these synced chores.': {
    zh: '家庭组里的每个人都能看到这些同步任务，也可以主动帮忙。',
    ru: 'Все участники семейной группы видят эти задачи и могут взять их на себя.',
    ko: '가족 그룹의 모두가 동기화된 일을 보고 자원할 수 있습니다.',
    tr: 'Aile grubundaki herkes bu eşitlenen işleri görebilir ve gönüllü olabilir.',
    ar: 'يمكن لكل فرد في مجموعة العائلة رؤية هذه المهام المتزامنة والتطوع لها.',
    kk: 'Отбасылық топтағы әр адам бұл синхрондалған істерді көріп, өз еркімен ала алады.',
  },
  'Pending': { zh: '待处理', ru: 'Ожидают', ko: '대기 중', tr: 'Bekleyen', ar: 'قيد الانتظار', kk: 'Күтуде' },
  'Completed': { zh: '已完成', ru: 'Выполнено', ko: '완료됨', tr: 'Tamamlandı', ar: 'مكتمل', kk: 'Аяқталды' },
  'All': { zh: '全部', ru: 'Все', ko: '전체', tr: 'Tümü', ar: 'الكل', kk: 'Барлығы' },
  'Due:': { zh: '截止：', ru: 'Срок:', ko: '기한:', tr: 'Son tarih:', ar: 'الموعد:', kk: 'Мерзімі:' },
  'Assigned to Me': { zh: '分配给我', ru: 'Назначено мне', ko: '나에게 배정됨', tr: 'Bana atandı', ar: 'مُسند إليّ', kk: 'Маған тағайындалды' },
  'Assigned to': { zh: '分配给', ru: 'Назначено:', ko: '배정:', tr: 'Atanan:', ar: 'مُسند إلى', kk: 'Тағайындалған:' },
  'Unassigned': { zh: '未分配', ru: 'Не назначено', ko: '미배정', tr: 'Atanmamış', ar: 'غير مُسند', kk: 'Тағайындалмаған' },
  'Volunteer': { zh: '我来做', ru: 'Взять на себя', ko: '자원하기', tr: 'Gönüllü ol', ar: 'تطوع', kk: 'Өзім аламын' },
  'Reassign...': { zh: '重新分配...', ru: 'Переназначить...', ko: '다시 배정...', tr: 'Yeniden ata...', ar: 'إعادة التعيين...', kk: 'Қайта тағайындау...' },
  'No tasks found': { zh: '没有找到任务', ru: 'Задачи не найдены', ko: '작업이 없습니다', tr: 'Görev bulunamadı', ar: 'لا توجد مهام', kk: 'Тапсырма табылмады' },
  'Try changing the filter or create a new task!': { zh: '试着更改筛选条件，或创建一个新任务。', ru: 'Измените фильтр или создайте новую задачу.', ko: '필터를 바꾸거나 새 작업을 만들어 보세요.', tr: 'Filtreyi değiştirin veya yeni görev oluşturun.', ar: 'جرّب تغيير الفلتر أو إنشاء مهمة جديدة.', kk: 'Сүзгіні өзгертіңіз немесе жаңа тапсырма жасаңыз.' },
  'Free plan task limit': { zh: '免费版任务限制', ru: 'Лимит задач бесплатного тарифа', ko: '무료 플랜 작업 제한', tr: 'Ücretsiz plan görev sınırı', ar: 'حد المهام في الخطة المجانية', kk: 'Тегін жоспар тапсырма шегі' },
  'Task Name': { zh: '任务名称', ru: 'Название задачи', ko: '작업 이름', tr: 'Görev adı', ar: 'اسم المهمة', kk: 'Тапсырма атауы' },
  'Assign To': { zh: '分配给', ru: 'Назначить', ko: '배정 대상', tr: 'Ata', ar: 'إسناد إلى', kk: 'Кімге тағайындау' },
  'Due Date': { zh: '截止日期', ru: 'Срок', ko: '마감일', tr: 'Son tarih', ar: 'تاريخ الاستحقاق', kk: 'Мерзімі' },
  'CareLoop chooses based on calendar availability': { zh: 'CareLoop 根据日历空闲情况选择', ru: 'CareLoop выбирает по свободному времени в календаре', ko: 'CareLoop가 캘린더 가능 시간을 보고 선택', tr: 'CareLoop takvim uygunluğuna göre seçer', ar: 'يختار CareLoop بناءً على توفر التقويم', kk: 'CareLoop күнтізбедегі бос уақытқа қарап таңдайды' },
  'Leave unassigned (Family can volunteer)': { zh: '暂不分配（家人可以主动认领）', ru: 'Оставить без назначения (семья может взять)', ko: '미배정으로 두기(가족이 자원 가능)', tr: 'Atanmamış bırak (aile gönüllü olabilir)', ar: 'اتركها بدون إسناد (يمكن للعائلة التطوع)', kk: 'Тағайындамай қалдыру (отбасы өз еркімен ала алады)' },
  'Adding Task...': { zh: '正在添加任务...', ru: 'Добавляем задачу...', ko: '작업 추가 중...', tr: 'Görev ekleniyor...', ar: 'جارٍ إضافة المهمة...', kk: 'Тапсырма қосылуда...' },
  'Task Limit Reached': { zh: '已达到任务上限', ru: 'Лимит задач достигнут', ko: '작업 한도 도달', tr: 'Görev sınırına ulaşıldı', ar: 'تم الوصول إلى حد المهام', kk: 'Тапсырма шегіне жетті' },
  'Save Family Task': { zh: '保存家庭任务', ru: 'Сохранить семейную задачу', ko: '가족 작업 저장', tr: 'Aile görevini kaydet', ar: 'حفظ مهمة العائلة', kk: 'Отбасылық тапсырманы сақтау' },
  'Active Medication Tracker': { zh: '当前用药追踪', ru: 'Трекер активных лекарств', ko: '복약 추적기', tr: 'Aktif ilaç takibi', ar: 'متتبع الأدوية النشطة', kk: 'Белсенді дәрі бақылағышы' },
  'Active prescriptions and supplemental dosing schedules for the elder.': { zh: '长辈当前处方和补充剂服用时间表。', ru: 'Текущие рецепты и графики приема добавок для пожилого.', ko: '어르신의 처방약과 보충제 복용 일정을 관리합니다.', tr: 'Yaşlı kişi için aktif reçeteler ve ek doz programları.', ar: 'الوصفات الحالية وجداول الجرعات الإضافية لكبير السن.', kk: 'Егде адамға арналған ағымдағы рецепттер мен қосымша дозалау кестелері.' },
  'Important Medical Notice': { zh: '重要医疗提示', ru: 'Важное медицинское уведомление', ko: '중요한 의료 안내', tr: 'Önemli tıbbi uyarı', ar: 'تنبيه طبي مهم', kk: 'Маңызды медициналық ескерту' },
  'Information is user-provided and should be verified with healthcare professionals. This platform is purely a coordination assistant, not a clinical recommendation tool.': { zh: '信息由用户提供，应由医疗专业人员确认。本平台只用于协调照护，不提供临床建议。', ru: 'Информация вводится пользователями и должна проверяться медицинскими специалистами. Платформа помогает координировать уход, но не дает клинических рекомендаций.', ko: '정보는 사용자가 입력한 것이며 의료 전문가에게 확인해야 합니다. 이 플랫폼은 조율 도구이지 임상 권고 도구가 아닙니다.', tr: 'Bilgiler kullanıcı tarafından sağlanır ve sağlık uzmanlarıyla doğrulanmalıdır. Bu platform yalnızca koordinasyon yardımcısıdır, klinik öneri aracı değildir.', ar: 'المعلومات يقدّمها المستخدمون ويجب التأكد منها مع مختصين صحيين. هذه المنصة أداة تنسيق فقط وليست أداة توصية طبية.', kk: 'Ақпаратты пайдаланушылар енгізеді және оны медицина мамандарымен тексеру керек. Бұл платформа тек үйлестіру көмекшісі, клиникалық ұсыныс құралы емес.' },
  'Dosage:': { zh: '剂量：', ru: 'Дозировка:', ko: '용량:', tr: 'Doz:', ar: 'الجرعة:', kk: 'Доза:' },
  'Taken': { zh: '已服用', ru: 'Принято', ko: '복용 완료', tr: 'Alındı', ar: 'تم التناول', kk: 'Қабылданды' },
  'I took this': { zh: '我已服用', ru: 'Я принял(а)', ko: '복용했어요', tr: 'Bunu aldım', ar: 'تناولت هذا', kk: 'Мен қабылдадым' },
  'No medications configured': { zh: '还没有设置用药', ru: 'Лекарства не настроены', ko: '설정된 약이 없습니다', tr: 'İlaç ayarlanmadı', ar: 'لم يتم إعداد أدوية', kk: 'Дәрілер бапталмаған' },
  'Get started by filling out the tracking form.': { zh: '填写右侧追踪表即可开始。', ru: 'Начните с заполнения формы отслеживания.', ko: '추적 양식을 작성해 시작하세요.', tr: 'Takip formunu doldurarak başlayın.', ar: 'ابدأ بملء نموذج المتابعة.', kk: 'Бақылау формасын толтырудан бастаңыз.' },
  'Configure Reminder': { zh: '设置提醒', ru: 'Настроить напоминание', ko: '알림 설정', tr: 'Hatırlatma ayarla', ar: 'إعداد تذكير', kk: 'Еске салғыш баптау' },
  'Medication Name': { zh: '药物名称', ru: 'Название лекарства', ko: '약 이름', tr: 'İlaç adı', ar: 'اسم الدواء', kk: 'Дәрі атауы' },
  'Dosage Amount': { zh: '剂量', ru: 'Дозировка', ko: '용량', tr: 'Doz miktarı', ar: 'مقدار الجرعة', kk: 'Доза мөлшері' },
  'Frequency Description': { zh: '服用频率', ru: 'Частота приема', ko: '복용 빈도', tr: 'Kullanım sıklığı', ar: 'وصف التكرار', kk: 'Қабылдау жиілігі' },
  'Reminder Time': { zh: '提醒时间', ru: 'Время напоминания', ko: '알림 시간', tr: 'Hatırlatma saati', ar: 'وقت التذكير', kk: 'Еске салу уақыты' },
  'Adding Reminder...': { zh: '正在添加提醒...', ru: 'Добавляем напоминание...', ko: '알림 추가 중...', tr: 'Hatırlatma ekleniyor...', ar: 'جارٍ إضافة التذكير...', kk: 'Еске салғыш қосылуда...' },
  'Save Medication Reminder': { zh: '保存用药提醒', ru: 'Сохранить напоминание о лекарстве', ko: '복약 알림 저장', tr: 'İlaç hatırlatmasını kaydet', ar: 'حفظ تذكير الدواء', kk: 'Дәрі еске салғышын сақтау' },
  'Device notifications': { zh: '设备通知', ru: 'Уведомления устройства', ko: '기기 알림', tr: 'Cihaz bildirimleri', ar: 'إشعارات الجهاز', kk: 'Құрылғы хабарландырулары' },
  'Enable': { zh: '开启', ru: 'Включить', ko: '켜기', tr: 'Etkinleştir', ar: 'تفعيل', kk: 'Қосу' },
  'Enabling...': { zh: '正在开启...', ru: 'Включаем...', ko: '켜는 중...', tr: 'Etkinleştiriliyor...', ar: 'جارٍ التفعيل...', kk: 'Қосылуда...' },
  'Remove device': { zh: '移除此设备', ru: 'Удалить устройство', ko: '기기 제거', tr: 'Cihazı kaldır', ar: 'إزالة الجهاز', kk: 'Құрылғыны жою' },
  'Removing...': { zh: '正在移除...', ru: 'Удаляем...', ko: '제거 중...', tr: 'Kaldırılıyor...', ar: 'جارٍ الإزالة...', kk: 'Жойылуда...' },
  'Family Group Configuration': { zh: '家庭组设置', ru: 'Настройки семейной группы', ko: '가족 그룹 설정', tr: 'Aile grubu ayarları', ar: 'إعدادات مجموعة العائلة', kk: 'Отбасылық топ баптаулары' },
  'Active care group parameters and sync details.': { zh: '当前照护组参数和同步信息。', ru: 'Параметры активной группы ухода и детали синхронизации.', ko: '현재 돌봄 그룹 설정과 동기화 정보입니다.', tr: 'Aktif bakım grubu ayarları ve eşitleme ayrıntıları.', ar: 'إعدادات مجموعة الرعاية النشطة وتفاصيل المزامنة.', kk: 'Белсенді күтім тобының параметрлері және синхрондау мәліметтері.' },
  'Sign Out': { zh: '退出登录', ru: 'Выйти', ko: '로그아웃', tr: 'Çıkış yap', ar: 'تسجيل الخروج', kk: 'Шығу' },
  'Current Care Group': { zh: '当前照护组', ru: 'Текущая группа ухода', ko: '현재 돌봄 그룹', tr: 'Mevcut bakım grubu', ar: 'مجموعة الرعاية الحالية', kk: 'Ағымдағы күтім тобы' },
  'Family Join Code': { zh: '家庭邀请码', ru: 'Код входа семьи', ko: '가족 참여 코드', tr: 'Aile katılım kodu', ar: 'رمز انضمام العائلة', kk: 'Отбасына қосылу коды' },
  'Copied to clipboard!': { zh: '已复制！', ru: 'Скопировано!', ko: '복사되었습니다!', tr: 'Panoya kopyalandı!', ar: 'تم النسخ!', kk: 'Көшірілді!' },
  'CareLoop profile settings': { zh: 'CareLoop 个人设置', ru: 'Настройки профиля CareLoop', ko: 'CareLoop 프로필 설정', tr: 'CareLoop profil ayarları', ar: 'إعدادات ملف CareLoop', kk: 'CareLoop профиль баптаулары' },
  'Caregiver type': { zh: '照护者类型', ru: 'Тип помощника', ko: '돌봄 제공자 유형', tr: 'Bakıcı türü', ar: 'نوع مقدم الرعاية', kk: 'Күтуші түрі' },
  'Family caregiver - my own family': { zh: '家庭照护者 - 我自己的家庭', ru: 'Семейный помощник - моя семья', ko: '가족 돌봄 제공자 - 내 가족', tr: 'Aile bakıcısı - kendi ailem', ar: 'مقدم رعاية عائلي - عائلتي', kk: 'Отбасылық күтуші - өз отбасым' },
  'Professional caregiver - multiple families': { zh: '专业照护者 - 多个家庭', ru: 'Профессиональный помощник - несколько семей', ko: '전문 돌봄 제공자 - 여러 가족', tr: 'Profesyonel bakıcı - birden fazla aile', ar: 'مقدم رعاية محترف - عدة عائلات', kk: 'Кәсіби күтуші - бірнеше отбасы' },
  'Elder AI check-ins per day': { zh: '长辈每日 AI 问候次数', ru: 'AI-проверок пожилого в день', ko: '어르신 일일 AI 체크인 횟수', tr: 'Yaşlı için günlük AI kontrol sayısı', ar: 'عدد اطمئنان AI اليومي لكبير السن', kk: 'Егде адамға күнделікті AI хабарласу саны' },
  'Save profile settings': { zh: '保存个人设置', ru: 'Сохранить настройки профиля', ko: '프로필 설정 저장', tr: 'Profil ayarlarını kaydet', ar: 'حفظ إعدادات الملف', kk: 'Профиль баптауларын сақтау' },
  'Settings saved.': { zh: '设置已保存。', ru: 'Настройки сохранены.', ko: '설정이 저장되었습니다.', tr: 'Ayarlar kaydedildi.', ar: 'تم حفظ الإعدادات.', kk: 'Баптаулар сақталды.' },
  'Privacy and data controls': { zh: '隐私和数据控制', ru: 'Конфиденциальность и управление данными', ko: '개인정보 및 데이터 관리', tr: 'Gizlilik ve veri kontrolleri', ar: 'الخصوصية والتحكم في البيانات', kk: 'Құпиялылық және деректерді басқару' },
  'Open privacy policy': { zh: '打开隐私政策', ru: 'Открыть политику конфиденциальности', ko: '개인정보 처리방침 열기', tr: 'Gizlilik politikasını aç', ar: 'فتح سياسة الخصوصية', kk: 'Құпиялылық саясатын ашу' },
  'Open terms': { zh: '打开服务条款', ru: 'Открыть условия', ko: '이용약관 열기', tr: 'Şartları aç', ar: 'فتح الشروط', kk: 'Шарттарды ашу' },
  'How to invite family members:': { zh: '如何邀请家人：', ru: 'Как пригласить членов семьи:', ko: '가족 초대 방법:', tr: 'Aile üyeleri nasıl davet edilir:', ar: 'كيفية دعوة أفراد العائلة:', kk: 'Отбасы мүшелерін қалай шақыруға болады:' },
  'Delete account': { zh: '删除账户', ru: 'Удалить аккаунт', ko: '계정 삭제', tr: 'Hesabı sil', ar: 'حذف الحساب', kk: 'Аккаунтты жою' },
  'Type DELETE': { zh: '输入 DELETE', ru: 'Введите DELETE', ko: 'DELETE 입력', tr: 'DELETE yazın', ar: 'اكتب DELETE', kk: 'DELETE деп жазыңыз' },
  'Delete my account': { zh: '删除我的账户', ru: 'Удалить мой аккаунт', ko: '내 계정 삭제', tr: 'Hesabımı sil', ar: 'حذف حسابي', kk: 'Менің аккаунтымды жою' },
  'Deleting...': { zh: '正在删除...', ru: 'Удаление...', ko: '삭제 중...', tr: 'Siliniyor...', ar: 'جارٍ الحذف...', kk: 'Жойылуда...' },
  'Care Group Directory': { zh: '照护组成员', ru: 'Участники группы ухода', ko: '돌봄 그룹 명단', tr: 'Bakım grubu dizini', ar: 'دليل مجموعة الرعاية', kk: 'Күтім тобының тізімі' },
  'Active participants in the group.': { zh: '当前组内成员。', ru: 'Активные участники группы.', ko: '그룹의 현재 참여자입니다.', tr: 'Gruptaki aktif katılımcılar.', ar: 'المشاركون النشطون في المجموعة.', kk: 'Топтағы белсенді қатысушылар.' },
  'You': { zh: '你', ru: 'Вы', ko: '나', tr: 'Siz', ar: 'أنت', kk: 'Сіз' },
  'Observer': { zh: '观察者', ru: 'Наблюдатель', ko: '관찰자', tr: 'Gözlemci', ar: 'مراقب', kk: 'Бақылаушы' },
  'App language': { zh: '应用语言', ru: 'Язык приложения', ko: '앱 언어', tr: 'Uygulama dili', ar: 'لغة التطبيق', kk: 'Қолданба тілі' },
  'Choose the language CareLoop uses across the landing page, login, and web app.': { zh: '选择 CareLoop 在落地页、登录和网页版中使用的语言。', ru: 'Выберите язык CareLoop для лендинга, входа и веб-приложения.', ko: '랜딩 페이지, 로그인, 웹 앱에서 CareLoop가 사용할 언어를 선택하세요.', tr: 'CareLoop’un açılış sayfası, giriş ve web uygulamasında kullanacağı dili seçin.', ar: 'اختر اللغة التي يستخدمها CareLoop في صفحة الهبوط وتسجيل الدخول وتطبيق الويب.', kk: 'CareLoop қону бетінде, кіруде және веб-қолданбада қолданатын тілді таңдаңыз.' },
  'Medical Safety Disclaimer': { zh: '医疗安全提示', ru: 'Медицинское предупреждение', ko: '의료 안전 안내', tr: 'Tıbbi güvenlik uyarısı', ar: 'تنبيه السلامة الطبية', kk: 'Медициналық қауіпсіздік ескертуі' },
  'Free CareLoop Companion usage': { zh: '免费版 CareLoop 陪伴助手使用量', ru: 'Использование CareLoop Companion в бесплатном тарифе', ko: '무료 CareLoop Companion 사용량', tr: 'Ücretsiz CareLoop Companion kullanımı', ar: 'استخدام CareLoop Companion المجاني', kk: 'Тегін CareLoop Companion қолдану' },
  'Daily AI Limit Reached': { zh: '已达到每日 AI 上限', ru: 'Дневной лимит AI достигнут', ko: '일일 AI 한도 도달', tr: 'Günlük AI sınırına ulaşıldı', ar: 'تم الوصول إلى حد AI اليومي', kk: 'Күнделікті AI шегіне жетті' },
  'Send Update to Family': { zh: '发送更新给家人', ru: 'Отправить обновление семье', ko: '가족에게 업데이트 보내기', tr: 'Aileye güncelleme gönder', ar: 'إرسال تحديث للعائلة', kk: 'Отбасына жаңарту жіберу' },
  'Update Processed Successfully!': { zh: '更新已成功处理！', ru: 'Обновление успешно обработано!', ko: '업데이트가 처리되었습니다!', tr: 'Güncelleme başarıyla işlendi!', ar: 'تمت معالجة التحديث بنجاح!', kk: 'Жаңарту сәтті өңделді!' },
  'CareLoop Companion Results': { zh: 'CareLoop 陪伴助手结果', ru: 'Результаты CareLoop Companion', ko: 'CareLoop Companion 결과', tr: 'CareLoop Companion sonuçları', ar: 'نتائج CareLoop Companion', kk: 'CareLoop Companion нәтижелері' },
  'Actions Saved Automatically': { zh: '行动已自动保存', ru: 'Действия сохранены автоматически', ko: '작업이 자동 저장됨', tr: 'Eylemler otomatik kaydedildi', ar: 'تم حفظ الإجراءات تلقائيًا', kk: 'Әрекеттер автоматты сақталды' },
  'Comforting Summary': { zh: '温暖总结', ru: 'Поддерживающая сводка', ko: '따뜻한 요약', tr: 'Rahatlatıcı özet', ar: 'ملخص مطمئن', kk: 'Жылы қорытынды' },
});

Object.assign(translations, {
  'Language': { zh: '语言', ru: 'Язык', ko: '언어', tr: 'Dil', ar: 'اللغة', kk: 'Тіл' },
  'Care circle': { zh: '照护圈', ru: 'Круг заботы', ko: '돌봄 그룹', tr: 'Bakım çevresi', ar: 'دائرة الرعاية', kk: 'Күтім тобы' },
  'Today': { zh: '今天', ru: 'Сегодня', ko: '오늘', tr: 'Bugün', ar: 'اليوم', kk: 'Бүгін' },
  'CareLoop Companion': { zh: 'CareLoop 陪伴助手', ru: 'CareLoop Companion', ko: 'CareLoop Companion', tr: 'CareLoop Companion', ar: 'CareLoop Companion', kk: 'CareLoop Companion' },
  'Care Hub': { zh: '照护中心', ru: 'Центр ухода', ko: '케어 허브', tr: 'Bakım merkezi', ar: 'مركز الرعاية', kk: 'Күтім орталығы' },
  'Calendar': { zh: '日历', ru: 'Календарь', ko: '캘린더', tr: 'Takvim', ar: 'التقويم', kk: 'Күнтізбе' },
  'Messages': { zh: '消息', ru: 'Сообщения', ko: '메시지', tr: 'Mesajlar', ar: 'الرسائل', kk: 'Хабарламалар' },
  'Elder default page': { zh: '长辈默认页面', ru: 'Стартовая страница старшего', ko: '어르신 기본 화면', tr: 'Yaşlı için başlangıç ekranı', ar: 'الصفحة الافتراضية لكبير السن', kk: 'Егде адамға арналған бастапқы бет' },
  'Talk to CareLoop': { zh: '和 CareLoop 说话', ru: 'Поговорить с CareLoop', ko: 'CareLoop와 이야기하기', tr: 'CareLoop ile konuş', ar: 'تحدث إلى CareLoop', kk: 'CareLoop-пен сөйлесу' },
  'Hi Margaret, ready to check in?': { zh: '嗨 Margaret，准备好聊一聊了吗？', ru: 'Здравствуйте, Маргарет. Готовы поговорить?', ko: 'Margaret님, 안녕하세요. 안부를 나눠볼까요?', tr: 'Merhaba Margaret, biraz konuşmaya hazır mısın?', ar: 'مرحبًا Margaret، هل أنتِ مستعدة للاطمئنان؟', kk: 'Сәлем, Margaret, жағдайыңызды білуге дайынсыз ба?' },
  'CareLoop asks one gentle question at a time, then organizes the useful details for the family.': {
    zh: 'CareLoop 一次只问一个温和的问题，然后把有用信息整理给家人。',
    ru: 'CareLoop задает по одному простому вопросу и собирает важные детали для семьи.',
    ko: 'CareLoop는 한 번에 하나씩 편안하게 묻고, 가족에게 필요한 내용을 정리합니다.',
    tr: 'CareLoop her seferinde kısa ve nazik bir soru sorar, sonra aile için yararlı ayrıntıları düzenler.',
    ar: 'يسأل CareLoop سؤالًا لطيفًا واحدًا في كل مرة، ثم ينظم التفاصيل المفيدة للعائلة.',
    kk: 'CareLoop бір уақытта бір ғана жайлы сұрақ қояды, содан кейін отбасыға керек мәліметтерді реттейді.',
  },
  'Repeat question': { zh: '重复问题', ru: 'Повторить вопрос', ko: '질문 다시 듣기', tr: 'Soruyu tekrarla', ar: 'إعادة السؤال', kk: 'Сұрақты қайталау' },
  'Switch to text': { zh: '切换到文字', ru: 'Перейти к тексту', ko: '문자로 전환', tr: 'Yazıya geç', ar: 'التحويل إلى النص', kk: 'Мәтінге ауысу' },
  'End talk': { zh: '结束对话', ru: 'Закончить разговор', ko: '대화 끝내기', tr: 'Konuşmayı bitir', ar: 'إنهاء الحديث', kk: 'Әңгімені аяқтау' },
  'Tasks': { zh: '任务', ru: 'Задачи', ko: '작업', tr: 'Görevler', ar: 'المهام', kk: 'Тапсырмалар' },
  'Appointments': { zh: '预约', ru: 'Встречи', ko: '예약', tr: 'Randevular', ar: 'المواعيد', kk: 'Кездесулер' },
  'Medications': { zh: '用药', ru: 'Лекарства', ko: '약', tr: 'İlaçlar', ar: 'الأدوية', kk: 'Дәрілер' },
  'Pick up prescription': { zh: '取处方药', ru: 'Забрать рецепт', ko: '처방약 찾아오기', tr: 'Reçeteyi teslim al', ar: 'استلام الوصفة الطبية', kk: 'Рецепт бойынша дәріні алу' },
  'Confirm dentist paperwork': { zh: '确认牙医文件', ru: 'Проверить документы стоматолога', ko: '치과 서류 확인', tr: 'Diş hekimi evrakını doğrula', ar: 'تأكيد أوراق طبيب الأسنان', kk: 'Тіс дәрігері құжаттарын растау' },
  'Accepted': { zh: '已接受', ru: 'Принято', ko: '수락됨', tr: 'Kabul edildi', ar: 'تم القبول', kk: 'Қабылданды' },
  'Requested': { zh: '已请求', ru: 'Запрошено', ko: '요청됨', tr: 'İstendi', ar: 'تم الطلب', kk: 'Сұралды' },
  'Family group chat': { zh: '家庭群聊', ru: 'Семейный чат', ko: '가족 단체 채팅', tr: 'Aile grup sohbeti', ar: 'دردشة العائلة الجماعية', kk: 'Отбасылық топтық чат' },
  'CareLoop is listening for action items': { zh: 'CareLoop 会识别需要行动的事项', ru: 'CareLoop отслеживает действия', ko: 'CareLoop가 해야 할 일을 찾아봅니다', tr: 'CareLoop yapılacak işleri dinliyor', ar: 'CareLoop يتابع الأمور التي تحتاج إجراءً', kk: 'CareLoop әрекет қажет ететін нәрселерді байқайды' },
  'CareLoop pinned': { zh: 'CareLoop 置顶', ru: 'CareLoop закрепил', ko: 'CareLoop 고정됨', tr: 'CareLoop sabitledi', ar: 'CareLoop ثبّت', kk: 'CareLoop бекітті' },
  'For one family getting organized with starter limits.': {
    zh: '适合一个家庭开始整理照护事项，有基础限制。',
    ru: 'Для одной семьи, которая начинает организовывать уход, с начальными лимитами.',
    ko: '기본 한도로 한 가족이 돌봄을 정리하기에 좋습니다.',
    tr: 'Başlangıç sınırlarıyla bir ailenin düzen kurması için.',
    ar: 'لعائلة واحدة تبدأ تنظيم الرعاية مع حدود أساسية.',
    kk: 'Бастапқы шектеулермен бір отбасының күтімді реттеуіне арналған.',
  },
  'For families that want CareLoop to handle more coordination automatically.': {
    zh: '适合希望 CareLoop 自动处理更多协调工作的家庭。',
    ru: 'Для семей, которые хотят, чтобы CareLoop автоматически вел больше координации.',
    ko: 'CareLoop가 더 많은 조율을 자동으로 처리하길 원하는 가족에게 적합합니다.',
    tr: 'CareLoop’un daha fazla koordinasyonu otomatik yürütmesini isteyen aileler için.',
    ar: 'للعائلات التي تريد من CareLoop أن يتولى مزيدًا من التنسيق تلقائيًا.',
    kk: 'CareLoop көбірек үйлестіруді автоматты атқарғанын қалайтын отбасыларға арналған.',
  },
  'Email': { zh: '邮箱', ru: 'Email', ko: '이메일', tr: 'E-posta', ar: 'البريد الإلكتروني', kk: 'Электрондық пошта' },
  'Privacy Policy': { zh: '隐私政策', ru: 'Политика конфиденциальности', ko: '개인정보 처리방침', tr: 'Gizlilik politikası', ar: 'سياسة الخصوصية', kk: 'Құпиялылық саясаты' },
  'Terms of Service': { zh: '服务条款', ru: 'Условия использования', ko: '이용약관', tr: 'Hizmet şartları', ar: 'شروط الخدمة', kk: 'Қызмет шарттары' },
  'Back': { zh: '返回', ru: 'Назад', ko: '뒤로', tr: 'Geri', ar: 'رجوع', kk: 'Артқа' },
  'Login': { zh: '登录', ru: 'Войти', ko: '로그인', tr: 'Giriş yap', ar: 'تسجيل الدخول', kk: 'Кіру' },
  'Create Account': { zh: '创建账户', ru: 'Создать аккаунт', ko: '계정 만들기', tr: 'Hesap oluştur', ar: 'إنشاء حساب', kk: 'Аккаунт жасау' },
  'Welcome Back': { zh: '欢迎回来', ru: 'С возвращением', ko: '다시 오신 걸 환영합니다', tr: 'Tekrar hoş geldiniz', ar: 'مرحبًا بعودتك', kk: 'Қайта келгеніңізге қуаныштымыз' },
  'Join CareLoop': { zh: '加入 CareLoop', ru: 'Присоединиться к CareLoop', ko: 'CareLoop 시작하기', tr: 'CareLoop’a katıl', ar: 'انضم إلى CareLoop', kk: 'CareLoop-қа қосылу' },
  'Email Address': { zh: '邮箱地址', ru: 'Email', ko: '이메일 주소', tr: 'E-posta adresi', ar: 'عنوان البريد الإلكتروني', kk: 'Электрондық пошта мекенжайы' },
  'Password': { zh: '密码', ru: 'Пароль', ko: '비밀번호', tr: 'Şifre', ar: 'كلمة المرور', kk: 'Құпиясөз' },
  'Full Name': { zh: '姓名', ru: 'Полное имя', ko: '이름', tr: 'Ad soyad', ar: 'الاسم الكامل', kk: 'Толық аты-жөні' },
  'I am a...': { zh: '我是...', ru: 'Я...', ko: '저는...', tr: 'Ben...', ar: 'أنا...', kk: 'Мен...' },
  'Family Caregiver': { zh: '家庭照护者', ru: 'Семейный помощник', ko: '가족 돌봄 제공자', tr: 'Aile bakıcısı', ar: 'مقدم رعاية عائلي', kk: 'Отбасылық күтуші' },
  'Professional Caregiver': { zh: '专业照护者', ru: 'Профессиональный помощник', ko: '전문 돌봄 제공자', tr: 'Profesyonel bakıcı', ar: 'مقدم رعاية محترف', kk: 'Кәсіби күтуші' },
  'Older Adult': { zh: '长辈', ru: 'Пожилой взрослый', ko: '어르신', tr: 'Yaşlı yetişkin', ar: 'كبير السن', kk: 'Егде адам' },
  'Care Circle Name': { zh: '照护圈名称', ru: 'Название круга заботы', ko: '돌봄 그룹 이름', tr: 'Bakım çevresi adı', ar: 'اسم دائرة الرعاية', kk: 'Күтім тобының атауы' },
  'Create Care Circle': { zh: '创建照护圈', ru: 'Создать круг заботы', ko: '돌봄 그룹 만들기', tr: 'Bakım çevresi oluştur', ar: 'إنشاء دائرة رعاية', kk: 'Күтім тобын жасау' },
  'Join Care Circle': { zh: '加入照护圈', ru: 'Войти в круг заботы', ko: '돌봄 그룹 참여', tr: 'Bakım çevresine katıl', ar: 'الانضمام إلى دائرة رعاية', kk: 'Күтім тобына қосылу' },
  'Invitation Join Code': { zh: '邀请码', ru: 'Код приглашения', ko: '초대 코드', tr: 'Davet kodu', ar: 'رمز الدعوة', kk: 'Шақыру коды' },
  'Older-adult profile': { zh: '长辈资料', ru: 'Профиль пожилого взрослого', ko: '어르신 프로필', tr: 'Yaşlı yetişkin profili', ar: 'ملف كبير السن', kk: 'Егде адам профилі' },
  'Display Name': { zh: '显示名称', ru: 'Отображаемое имя', ko: '표시 이름', tr: 'Görünen ad', ar: 'اسم العرض', kk: 'Көрсетілетін аты' },
  'Age': { zh: '年龄', ru: 'Возраст', ko: '나이', tr: 'Yaş', ar: 'العمر', kk: 'Жас' },
  'Preferences': { zh: '偏好', ru: 'Предпочтения', ko: '선호 사항', tr: 'Tercihler', ar: 'التفضيلات', kk: 'Қалаулар' },
  'Demo Support Notes': { zh: '演示支持备注', ru: 'Демо-заметки поддержки', ko: '데모 지원 메모', tr: 'Demo destek notları', ar: 'ملاحظات دعم تجريبية', kk: 'Демо қолдау жазбалары' },
  'Finish setup': { zh: '完成设置', ru: 'Завершить настройку', ko: '설정 완료', tr: 'Kurulumu tamamla', ar: 'إنهاء الإعداد', kk: 'Баптауды аяқтау' },
  'Saving...': { zh: '正在保存...', ru: 'Сохранение...', ko: '저장 중...', tr: 'Kaydediliyor...', ar: 'جارٍ الحفظ...', kk: 'Сақталуда...' },
  'Creating...': { zh: '正在创建...', ru: 'Создание...', ko: '만드는 중...', tr: 'Oluşturuluyor...', ar: 'جارٍ الإنشاء...', kk: 'Жасалуда...' },
  'Joining...': { zh: '正在加入...', ru: 'Вход...', ko: '참여 중...', tr: 'Katılınıyor...', ar: 'جارٍ الانضمام...', kk: 'Қосылуда...' },
  'Pinned for everyone': { zh: '所有人可见的置顶信息', ru: 'Закреплено для всех', ko: '모두를 위한 고정 정보', tr: 'Herkes için sabitlenenler', ar: 'مثبّت للجميع', kk: 'Барлығына бекітілген' },
  'Shared essentials the whole care circle can edit.': { zh: '整个照护圈都可以编辑的重要信息。', ru: 'Важная информация, которую может редактировать весь круг заботы.', ko: '돌봄 그룹 모두가 수정할 수 있는 핵심 정보입니다.', tr: 'Tüm bakım çevresinin düzenleyebileceği önemli bilgiler.', ar: 'معلومات أساسية يمكن لكل دائرة الرعاية تعديلها.', kk: 'Күтім тобындағы барлық адам өңдей алатын маңызды ақпарат.' },
  'Important family reminders will appear here.': { zh: '重要家庭提醒会显示在这里。', ru: 'Здесь появятся важные семейные напоминания.', ko: '중요한 가족 알림이 여기에 표시됩니다.', tr: 'Önemli aile hatırlatmaları burada görünecek.', ar: 'ستظهر تذكيرات العائلة المهمة هنا.', kk: 'Маңызды отбасылық еске салғыштар осында көрсетіледі.' },
  'Save pinned info': { zh: '保存置顶信息', ru: 'Сохранить закрепленное', ko: '고정 정보 저장', tr: 'Sabit bilgiyi kaydet', ar: 'حفظ المعلومات المثبتة', kk: 'Бекітілген ақпаратты сақтау' },
  'AI watching': { zh: 'AI 正在关注', ru: 'AI следит', ko: 'AI가 확인 중', tr: 'AI izliyor', ar: 'الذكاء الاصطناعي يتابع', kk: 'AI бақылауда' },
  'Message the family...': { zh: '给家人发消息...', ru: 'Напишите семье...', ko: '가족에게 메시지...', tr: 'Aileye mesaj yaz...', ar: 'اكتب للعائلة...', kk: 'Отбасыға хабарлама жазу...' },
  'Send': { zh: '发送', ru: 'Отправить', ko: '보내기', tr: 'Gönder', ar: 'إرسال', kk: 'Жіберу' },
  'No family messages yet.': { zh: '还没有家庭消息。', ru: 'Семейных сообщений пока нет.', ko: '아직 가족 메시지가 없습니다.', tr: 'Henüz aile mesajı yok.', ar: 'لا توجد رسائل عائلية بعد.', kk: 'Әзірге отбасылық хабарлама жоқ.' },
  'Shared Appointment Calendar': { zh: '共享预约日历', ru: 'Общий календарь встреч', ko: '공유 예약 캘린더', tr: 'Ortak randevu takvimi', ar: 'تقويم المواعيد المشترك', kk: 'Ортақ кездесу күнтізбесі' },
  'Show calendars': { zh: '显示日历', ru: 'Показать календари', ko: '캘린더 표시', tr: 'Takvimleri göster', ar: 'عرض التقاويم', kk: 'Күнтізбелерді көрсету' },
  'Schedule Clinic Visit': { zh: '安排门诊预约', ru: 'Запланировать визит', ko: '병원 방문 예약', tr: 'Klinik ziyaretini planla', ar: 'جدولة زيارة العيادة', kk: 'Емханаға баруды жоспарлау' },
  'Save Appointment': { zh: '保存预约', ru: 'Сохранить встречу', ko: '예약 저장', tr: 'Randevuyu kaydet', ar: 'حفظ الموعد', kk: 'Кездесуді сақтау' },
  'Mark Unavailable': { zh: '标记不可用时间', ru: 'Отметить недоступность', ko: '불가능한 시간 표시', tr: 'Uygun değil olarak işaretle', ar: 'تحديد وقت غير متاح', kk: 'Қолжетімсіз деп белгілеу' },
  'Save unavailable time': { zh: '保存不可用时间', ru: 'Сохранить недоступность', ko: '불가능한 시간 저장', tr: 'Uygun olmayan zamanı kaydet', ar: 'حفظ وقت عدم التوفر', kk: 'Қолжетімсіз уақытты сақтау' },
});

Object.assign(translations, {
  'Enable CareLoop notifications': {
    zh: '开启 CareLoop 通知',
    ru: 'Включить уведомления CareLoop',
    ko: 'CareLoop 알림 켜기',
    tr: 'CareLoop bildirimlerini aç',
    ar: 'تفعيل إشعارات CareLoop',
    kk: 'CareLoop хабарландыруларын қосу',
  },
  'CareLoop can send friendly morning and evening check-ins, plus replies from your family.': {
    zh: 'CareLoop 可以发送温和的早晚问候，也会提醒你家人的回复。',
    ru: 'CareLoop может отправлять дружеские утренние и вечерние проверки, а также ответы семьи.',
    ko: 'CareLoop가 아침과 저녁에 따뜻한 안부를 보내고 가족 답장도 알려줍니다.',
    tr: 'CareLoop sabah ve akşam nazik kontroller, ayrıca ailenizden gelen yanıtları gönderebilir.',
    ar: 'يمكن لـ CareLoop إرسال اطمئنان صباحي ومسائي لطيف، إضافة إلى ردود عائلتك.',
    kk: 'CareLoop таңертең және кешке жылы хабарласып, отбасыңыздың жауаптарын да жеткізе алады.',
  },
  'CareLoop can alert you when tasks are assigned, appointments are coming up, and AI updates need attention.': {
    zh: '当有任务分配、预约临近或 AI 更新需要关注时，CareLoop 会提醒你。',
    ru: 'CareLoop уведомит вас о назначенных задачах, предстоящих встречах и важных AI-обновлениях.',
    ko: '작업이 배정되거나 예약이 다가오거나 AI 업데이트 확인이 필요할 때 CareLoop가 알려줍니다.',
    tr: 'Görev atandığında, randevular yaklaştığında ve AI güncellemeleri ilgi istediğinde CareLoop sizi uyarır.',
    ar: 'ينبهك CareLoop عند إسناد المهام، واقتراب المواعيد، ووجود تحديثات AI تحتاج انتباهًا.',
    kk: 'Тапсырма тағайындалғанда, кездесу жақындағанда және AI жаңартуы назар қажет еткенде CareLoop ескертеді.',
  },
  'Dismiss notification prompt': { zh: '关闭通知提示', ru: 'Скрыть запрос уведомлений', ko: '알림 안내 닫기', tr: 'Bildirim isteğini kapat', ar: 'إغلاق طلب الإشعارات', kk: 'Хабарландыру сұрауын жабу' },
  'Close CareLoop check-in': { zh: '关闭 CareLoop 问候', ru: 'Закрыть проверку CareLoop', ko: 'CareLoop 체크인 닫기', tr: 'CareLoop kontrolünü kapat', ar: 'إغلاق اطمئنان CareLoop', kk: 'CareLoop хабарласуын жабу' },
  'CareLoop Companion notifications are on. I will check in gently twice a day, and your family can receive task and calendar updates.': {
    zh: 'CareLoop 陪伴助手通知已开启。我会每天温和问候两次，你的家人也能收到任务和日历更新。',
    ru: 'Уведомления CareLoop Companion включены. Я буду мягко проверять самочувствие два раза в день, а семья сможет получать задачи и обновления календаря.',
    ko: 'CareLoop Companion 알림이 켜졌습니다. 하루 두 번 부드럽게 안부를 묻고, 가족은 작업과 캘린더 업데이트를 받을 수 있습니다.',
    tr: 'CareLoop Companion bildirimleri açık. Günde iki kez nazikçe kontrol edeceğim; aileniz görev ve takvim güncellemelerini alabilir.',
    ar: 'تم تفعيل إشعارات CareLoop Companion. سأطمئن بلطف مرتين يوميًا، ويمكن لعائلتك تلقي تحديثات المهام والتقويم.',
    kk: 'CareLoop Companion хабарландырулары қосылды. Мен күніне екі рет жайлап хабарласамын, ал отбасыңыз тапсырма мен күнтізбе жаңартуларын ала алады.',
  },
  'CareLoop notifications are on. You will receive assigned task, calendar, and AI family updates on this device.': {
    zh: 'CareLoop 通知已开启。你会在此设备上收到分配任务、日历和 AI 家庭更新。',
    ru: 'Уведомления CareLoop включены. На это устройство будут приходить назначенные задачи, календарь и семейные AI-обновления.',
    ko: 'CareLoop 알림이 켜졌습니다. 이 기기에서 배정된 작업, 캘린더, AI 가족 업데이트를 받습니다.',
    tr: 'CareLoop bildirimleri açık. Bu cihazda atanmış görev, takvim ve AI aile güncellemelerini alacaksınız.',
    ar: 'تم تفعيل إشعارات CareLoop. ستتلقى على هذا الجهاز تحديثات المهام والتقويم والعائلة من AI.',
    kk: 'CareLoop хабарландырулары қосылды. Бұл құрылғыға тағайындалған тапсырма, күнтізбе және AI отбасылық жаңартулары келеді.',
  },
  'CareLoop could not enable notifications on this device.': {
    zh: 'CareLoop 无法在此设备上开启通知。',
    ru: 'CareLoop не смог включить уведомления на этом устройстве.',
    ko: '이 기기에서 CareLoop 알림을 켤 수 없습니다.',
    tr: 'CareLoop bu cihazda bildirimleri açamadı.',
    ar: 'تعذر على CareLoop تفعيل الإشعارات على هذا الجهاز.',
    kk: 'CareLoop бұл құрылғыда хабарландыруларды қоса алмады.',
  },
  'Medical Safety Disclaimer': { zh: '医疗安全提示', ru: 'Медицинское предупреждение', ko: '의료 안전 안내', tr: 'Tıbbi güvenlik uyarısı', ar: 'تنبيه السلامة الطبية', kk: 'Медициналық қауіпсіздік ескертуі' },
  'CareLoop Companion analyzes notes for non-medical coordination (errands, scheduling, chores). It does not diagnose illnesses or recommend treatment. Call local emergency services (e.g., 911) for immediate medical help.': {
    zh: 'CareLoop 陪伴助手只分析笔记中的非医疗协调事项，例如跑腿、安排时间和家务。它不会诊断疾病或建议治疗。需要立即医疗帮助时，请拨打当地急救电话。',
    ru: 'CareLoop Companion анализирует заметки только для немедицинской координации: поручения, расписание и бытовые дела. Он не ставит диагнозы и не рекомендует лечение. При срочной медицинской помощи звоните в местные экстренные службы.',
    ko: 'CareLoop Companion은 심부름, 일정, 집안일 같은 비의료 조율을 위해 메모를 분석합니다. 질병을 진단하거나 치료를 권하지 않습니다. 즉각적인 의료 도움이 필요하면 지역 응급 서비스에 연락하세요.',
    tr: 'CareLoop Companion notları yalnızca tıbbi olmayan koordinasyon için analiz eder: işler, planlama ve ev görevleri. Hastalık teşhisi koymaz veya tedavi önermez. Acil tıbbi yardım için yerel acil servisi arayın.',
    ar: 'يحلل CareLoop Companion الملاحظات للتنسيق غير الطبي فقط، مثل المشاوير والجدولة والمهام المنزلية. لا يشخّص الأمراض ولا يقترح علاجًا. عند الحاجة إلى مساعدة طبية فورية، اتصل بخدمات الطوارئ المحلية.',
    kk: 'CareLoop Companion жазбаларды тек медициналық емес үйлестіру үшін талдайды: шаруалар, жоспарлау және үй тапсырмалары. Ол диагноз қоймайды және ем ұсынбайды. Шұғыл медициналық көмек керек болса, жергілікті жедел қызметке қоңырау шалыңыз.',
  },
  'Provide updates through text or simulated voice. CareLoop Companion will organize needs into friendly, actionable family tasks.': {
    zh: '可以用文字或模拟语音提供更新。CareLoop 陪伴助手会把需求整理成友好、可执行的家庭任务。',
    ru: 'Передавайте обновления текстом или через имитацию голоса. CareLoop Companion превратит потребности в понятные семейные задачи.',
    ko: '문자나 음성 시뮬레이션으로 업데이트를 남기세요. CareLoop Companion이 필요한 일을 가족이 실행할 수 있게 정리합니다.',
    tr: 'Güncellemeleri metinle veya simüle sesle paylaşın. CareLoop Companion ihtiyaçları aile için nazik ve uygulanabilir görevlere dönüştürür.',
    ar: 'قدّم التحديثات بالنص أو بالصوت التجريبي. سينظم CareLoop Companion الاحتياجات في مهام عائلية واضحة ولطيفة.',
    kk: 'Жаңартуларды мәтінмен немесе имитациялық дауыспен беріңіз. CareLoop Companion қажеттіліктерді отбасы орындай алатын түсінікті тапсырмаларға реттейді.',
  },
  'Type anything here... (e.g. \'My back hurts today and I need someone to buy groceries and walk the dog.\')': {
    zh: '在这里输入任何内容……例如：“我今天背有点疼，需要有人买菜。”',
    ru: 'Напишите здесь что угодно... например: «Сегодня болит спина, нужна помощь с продуктами».',
    ko: '여기에 편하게 입력하세요... 예: “오늘 허리가 아파서 장보기 도움이 필요해요.”',
    tr: 'Buraya istediğinizi yazın... örn. “Bugün sırtım ağrıyor, alışveriş için yardıma ihtiyacım var.”',
    ar: 'اكتب أي شيء هنا... مثلًا: "ظهري يؤلمني اليوم وأحتاج من يشتري بعض الأغراض."',
    kk: 'Мұнда кез келген нәрсені жазыңыз... мысалы: «Бүгін белім ауырады, азық-түлік алуға көмек керек.»',
  },
  'Tap to speak (Simulated Voice Recognition)': { zh: '点击说话（模拟语音识别）', ru: 'Нажмите, чтобы говорить (имитация распознавания)', ko: '눌러서 말하기(음성 인식 시뮬레이션)', tr: 'Konuşmak için dokun (simüle ses tanıma)', ar: 'اضغط للتحدث (تعرف صوتي تجريبي)', kk: 'Сөйлеу үшін басыңыз (дауыс тануды имитациялау)' },
  'Capturing spoken audio...': { zh: '正在捕捉语音……', ru: 'Записываем голос...', ko: '음성을 듣는 중...', tr: 'Ses alınıyor...', ar: 'جارٍ التقاط الصوت...', kk: 'Дауыс жазылуда...' },
  'Done (Stop)': { zh: '完成（停止）', ru: 'Готово (стоп)', ko: '완료(중지)', tr: 'Bitti (Durdur)', ar: 'تم (إيقاف)', kk: 'Дайын (тоқтату)' },
  'Organizing update with CareLoop Companion...': { zh: 'CareLoop 陪伴助手正在整理更新……', ru: 'CareLoop Companion整理ляет обновление...', ko: 'CareLoop Companion이 업데이트를 정리 중...', tr: 'CareLoop Companion güncellemeyi düzenliyor...', ar: 'ينظم CareLoop Companion التحديث...', kk: 'CareLoop Companion жаңартуды реттеп жатыр...' },
  'CareLoop Companion created the family update and assigned follow-up tasks automatically.': {
    zh: 'CareLoop 陪伴助手已创建家庭更新，并自动分配后续任务。',
    ru: 'CareLoop Companion создал семейное обновление и автоматически назначил дальнейшие задачи.',
    ko: 'CareLoop Companion이 가족 업데이트를 만들고 후속 작업을 자동 배정했습니다.',
    tr: 'CareLoop Companion aile güncellemesini oluşturdu ve takip görevlerini otomatik atadı.',
    ar: 'أنشأ CareLoop Companion تحديث العائلة وعيّن مهام المتابعة تلقائيًا.',
    kk: 'CareLoop Companion отбасылық жаңартуды жасап, кейінгі тапсырмаларды автоматты тағайындады.',
  },
  'The update was posted to the family dashboard and follow-ups were assigned': {
    zh: '更新已发布到家庭面板，后续事项已分配',
    ru: 'Обновление опубликовано на семейной панели, дальнейшие задачи назначены',
    ko: '업데이트가 가족 대시보드에 올라갔고 후속 작업이 배정되었습니다',
    tr: 'Güncelleme aile paneline gönderildi ve takipler atandı',
    ar: 'تم نشر التحديث في لوحة العائلة وتم تعيين المتابعة',
    kk: 'Жаңарту отбасылық панельге жарияланды және кейінгі әрекеттер тағайындалды',
  },
  'to': { zh: '给', ru: 'для', ko: '에게', tr: 'şuna:', ar: 'إلى', kk: 'мына адамға:' },
  'Tasks Created': { zh: '已创建任务', ru: 'Созданные задачи', ko: '생성된 작업', tr: 'Oluşturulan görevler', ar: 'المهام التي تم إنشاؤها', kk: 'Жасалған тапсырмалар' },
  'Created': { zh: '已创建', ru: 'Создано', ko: '생성됨', tr: 'Oluşturuldu', ar: 'تم الإنشاء', kk: 'Жасалды' },
  'Caregiver Non-Medical Suggestions': { zh: '照护者非医疗建议', ru: 'Немедицинские предложения для помощника', ko: '돌봄 제공자를 위한 비의료 제안', tr: 'Bakıcı için tıbbi olmayan öneriler', ar: 'اقتراحات غير طبية لمقدم الرعاية', kk: 'Күтушіге медициналық емес ұсыныстар' },
  'Family dashboard updated': { zh: '家庭面板已更新', ru: 'Семейная панель обновлена', ko: '가족 대시보드가 업데이트됨', tr: 'Aile paneli güncellendi', ar: 'تم تحديث لوحة العائلة', kk: 'Отбасылық панель жаңартылды' },
  'Waiting for Check-In Update': { zh: '等待问候更新', ru: 'Ожидаем обновление проверки', ko: '체크인 업데이트 대기 중', tr: 'Kontrol güncellemesi bekleniyor', ar: 'بانتظار تحديث الاطمئنان', kk: 'Хабарласу жаңартуы күтілуде' },
  'Type or record an update (e.g. mood, chores, request) on the left. CareLoop Companion will organize it in real time.': {
    zh: '在左侧输入或录制更新，例如心情、家务或请求。CareLoop 陪伴助手会实时整理。',
    ru: 'Введите или запишите обновление слева: настроение, дела или просьбу. CareLoop Companion整理лит это в реальном времени.',
    ko: '왼쪽에 기분, 집안일, 요청 같은 업데이트를 입력하거나 녹음하세요. CareLoop Companion이 실시간으로 정리합니다.',
    tr: 'Solda ruh hali, işler veya istek gibi bir güncelleme yazın ya da kaydedin. CareLoop Companion bunu anında düzenler.',
    ar: 'اكتب أو سجّل تحديثًا في الجهة اليسرى مثل الحالة أو المهام أو الطلب. سينظمه CareLoop Companion فورًا.',
    kk: 'Сол жақта көңіл күй, шаруа немесе өтініш сияқты жаңартуды жазыңыз не жазыңыз. CareLoop Companion оны бірден реттейді.',
  },
  'Synchronized view of medical visits, clinical follow-ups, and family outings.': {
    zh: '同步查看就医、复诊和家庭外出安排。',
    ru: 'Синхронизированный вид медицинских визитов, наблюдений и семейных поездок.',
    ko: '진료, 후속 방문, 가족 외출을 함께 보는 화면입니다.',
    tr: 'Tıbbi ziyaretler, klinik takipler ve aile gezileri için eşitlenmiş görünüm.',
    ar: 'عرض متزامن للزيارات الطبية والمتابعات والخروجات العائلية.',
    kk: 'Медициналық барулар, клиникалық бақылаулар және отбасылық шығулардың ортақ көрінісі.',
  },
  'Previous month': { zh: '上个月', ru: 'Предыдущий месяц', ko: '이전 달', tr: 'Önceki ay', ar: 'الشهر السابق', kk: 'Алдыңғы ай' },
  'Next month': { zh: '下个月', ru: 'Следующий месяц', ko: '다음 달', tr: 'Sonraki ay', ar: 'الشهر التالي', kk: 'Келесі ай' },
  'visible appointment': { zh: '个可见预约', ru: 'видимая встреча', ko: '개의 표시된 예약', tr: 'görünür randevu', ar: 'موعد ظاهر', kk: 'көрінетін кездесу' },
  'visible appointments': { zh: '个可见预约', ru: 'видимых встреч', ko: '개의 표시된 예약', tr: 'görünür randevu', ar: 'مواعيد ظاهرة', kk: 'көрінетін кездесу' },
  'Sun': { zh: '日', ru: 'Вс', ko: '일', tr: 'Paz', ar: 'الأحد', kk: 'Жс' },
  'Mon': { zh: '一', ru: 'Пн', ko: '월', tr: 'Pzt', ar: 'الاثنين', kk: 'Дс' },
  'Tue': { zh: '二', ru: 'Вт', ko: '화', tr: 'Sal', ar: 'الثلاثاء', kk: 'Сс' },
  'Wed': { zh: '三', ru: 'Ср', ko: '수', tr: 'Çar', ar: 'الأربعاء', kk: 'Ср' },
  'Thu': { zh: '四', ru: 'Чт', ko: '목', tr: 'Per', ar: 'الخميس', kk: 'Бс' },
  'Fri': { zh: '五', ru: 'Пт', ko: '금', tr: 'Cum', ar: 'الجمعة', kk: 'Жм' },
  'Sat': { zh: '六', ru: 'Сб', ko: '토', tr: 'Cmt', ar: 'السبت', kk: 'Сб' },
  'more': { zh: '更多', ru: 'еще', ko: '개 더', tr: 'daha', ar: 'أخرى', kk: 'тағы' },
  'Driver:': { zh: '司机：', ru: 'Водитель:', ko: '운전:', tr: 'Sürücü:', ar: 'السائق:', kk: 'Жүргізуші:' },
  'Me': { zh: '我', ru: 'я', ko: '나', tr: 'Ben', ar: 'أنا', kk: 'Мен' },
  'No driver assigned': { zh: '尚未分配司机', ru: 'Водитель не назначен', ko: '운전자가 배정되지 않음', tr: 'Sürücü atanmadı', ar: 'لم يتم تعيين سائق', kk: 'Жүргізуші тағайындалмаған' },
  'Volunteer as Driver': { zh: '自愿当司机', ru: 'Стать водителем', ko: '운전 자원하기', tr: 'Sürücü olarak gönüllü ol', ar: 'التطوع كسائق', kk: 'Жүргізуші болуға ерікті болу' },
  'Reassign driver...': { zh: '重新分配司机……', ru: 'Переназначить водителя...', ko: '운전자 재배정...', tr: 'Sürücüyü yeniden ata...', ar: 'إعادة تعيين السائق...', kk: 'Жүргізушіні қайта тағайындау...' },
  'Delete Appointment': { zh: '删除预约', ru: 'Удалить встречу', ko: '예약 삭제', tr: 'Randevuyu sil', ar: 'حذف الموعد', kk: 'Кездесуді жою' },
  'No appointments scheduled': { zh: '还没有预约', ru: 'Встречи не запланированы', ko: '예약된 일정이 없습니다', tr: 'Planlanmış randevu yok', ar: 'لا توجد مواعيد مجدولة', kk: 'Жоспарланған кездесу жоқ' },
  'Get started by creating a scheduled clinic visit.': { zh: '先创建一个门诊预约。', ru: 'Начните с создания визита в клинику.', ko: '병원 방문 일정을 만들어 시작하세요.', tr: 'Planlı bir klinik ziyareti oluşturarak başlayın.', ar: 'ابدأ بإنشاء زيارة عيادة مجدولة.', kk: 'Емханаға жоспарланған баруды жасаудан бастаңыз.' },
  'Synced Unavailable Time': { zh: '同步的不可用时间', ru: 'Синхронизированное недоступное время', ko: '동기화된 불가능 시간', tr: 'Eşitlenen uygun olmayan zaman', ar: 'أوقات عدم التوفر المتزامنة', kk: 'Синхрондалған қолжетімсіз уақыт' },
  'No unavailable time for the selected calendars.': { zh: '所选日历没有不可用时间。', ru: 'Для выбранных календарей нет недоступного времени.', ko: '선택한 캘린더에 불가능 시간이 없습니다.', tr: 'Seçili takvimlerde uygun olmayan zaman yok.', ar: 'لا توجد أوقات عدم توفر للتقاويم المحددة.', kk: 'Таңдалған күнтізбелерде қолжетімсіз уақыт жоқ.' },
  'Doctor / Appointment Specialty': { zh: '医生 / 预约类型', ru: 'Врач / специализация встречи', ko: '의사 / 예약 분야', tr: 'Doktor / randevu uzmanlığı', ar: 'الطبيب / نوع الموعد', kk: 'Дәрігер / кездесу мамандығы' },
  'Dr. Smith Cardiologist, Dentist, Eye Exam': { zh: '例如：Smith 医生心脏科、牙医、眼科检查', ru: 'например: доктор Смит, кардиолог; стоматолог; проверка зрения', ko: '예: 스미스 의사 심장내과, 치과, 안과 검사', tr: 'örn. Dr. Smith kardiyolog, diş hekimi, göz muayenesi', ar: 'مثل: د. سميث طبيب قلب، طبيب أسنان، فحص عين', kk: 'мысалы: доктор Смит кардиолог, тіс дәрігері, көз тексерісі' },
  'Appointment Date': { zh: '预约日期', ru: 'Дата встречи', ko: '예약 날짜', tr: 'Randevu tarihi', ar: 'تاريخ الموعد', kk: 'Кездесу күні' },
  'Time': { zh: '时间', ru: 'Время', ko: '시간', tr: 'Saat', ar: 'الوقت', kk: 'Уақыт' },
  'Assigned Driver (Optional)': { zh: '分配司机（可选）', ru: 'Назначенный водитель (необязательно)', ko: '배정 운전자(선택)', tr: 'Atanan sürücü (isteğe bağlı)', ar: 'السائق المعين (اختياري)', kk: 'Тағайындалған жүргізуші (міндетті емес)' },
  'CareLoop chooses based on calendar availability': { zh: 'CareLoop 根据日历空闲时间选择', ru: 'CareLoop выберет по доступности в календаре', ko: 'CareLoop가 캘린더 가능 시간을 보고 선택', tr: 'CareLoop takvim uygunluğuna göre seçer', ar: 'يختار CareLoop حسب توفر التقويم', kk: 'CareLoop күнтізбедегі қолжетімділікке қарай таңдайды' },
  'No driver assigned (Family can volunteer)': { zh: '不分配司机（家人可自愿）', ru: 'Водитель не назначен (семья может откликнуться)', ko: '운전자 미배정(가족이 자원 가능)', tr: 'Sürücü atanmadı (aile gönüllü olabilir)', ar: 'لا يوجد سائق معين (يمكن للعائلة التطوع)', kk: 'Жүргізуші тағайындалмады (отбасы ерікті бола алады)' },
  'Scheduling...': { zh: '正在安排……', ru: 'Планируем...', ko: '예약 중...', tr: 'Planlanıyor...', ar: 'جارٍ الجدولة...', kk: 'Жоспарлануда...' },
  'Date': { zh: '日期', ru: 'Дата', ko: '날짜', tr: 'Tarih', ar: 'التاريخ', kk: 'Күн' },
  'Start': { zh: '开始', ru: 'Начало', ko: '시작', tr: 'Başlangıç', ar: 'البداية', kk: 'Басталуы' },
  'End': { zh: '结束', ru: 'Конец', ko: '종료', tr: 'Bitiş', ar: 'النهاية', kk: 'Аяқталуы' },
  'Note': { zh: '备注', ru: 'Заметка', ko: '메모', tr: 'Not', ar: 'ملاحظة', kk: 'Жазба' },
  'School pickup, work shift, resting': { zh: '接孩子、上班、休息', ru: 'забрать из школы, рабочая смена, отдых', ko: '학교 픽업, 근무, 휴식', tr: 'Okuldan alma, iş vardiyası, dinlenme', ar: 'اصطحاب من المدرسة، وردية عمل، راحة', kk: 'мектептен алу, жұмыс ауысымы, демалу' },
  'Last updated by': { zh: '最后更新者：', ru: 'Последнее обновление:', ko: '마지막 수정:', tr: 'Son güncelleyen:', ar: 'آخر تحديث بواسطة:', kk: 'Соңғы жаңартқан:' },
  'Example: Dad prefers calls after dinner. Bring insurance card to Tuesday appointment.': {
    zh: '例如：爸爸喜欢晚饭后接电话。周二预约要带保险卡。',
    ru: 'Например: папе удобнее звонить после ужина. На встречу во вторник взять страховую карту.',
    ko: '예: 아빠는 저녁 식사 후 전화를 선호합니다. 화요일 예약에 보험 카드를 가져가세요.',
    tr: 'Örnek: Babam akşam yemeğinden sonra aranmayı tercih eder. Salı randevusuna sigorta kartını götürün.',
    ar: 'مثال: يفضل أبي المكالمات بعد العشاء. أحضر بطاقة التأمين لموعد الثلاثاء.',
    kk: 'Мысалы: әкем кешкі астан кейін қоңырауды қалайды. Сейсенбі кездесуіне сақтандыру картасын әкелу керек.',
  },
  'CareLoop pulls out action items without showing everything as a task.': {
    zh: 'CareLoop 会提取行动事项，但不会把所有内容都变成任务。',
    ru: 'CareLoop выделяет действия, не превращая всё подряд в задачи.',
    ko: 'CareLoop는 모든 내용을 작업으로 만들지 않고 필요한 행동만 찾아냅니다.',
    tr: 'CareLoop her şeyi göreve çevirmeden yapılacakları çıkarır.',
    ar: 'يستخرج CareLoop عناصر العمل دون تحويل كل شيء إلى مهمة.',
    kk: 'CareLoop бәрін тапсырма қылмай, қажет әрекеттерді бөліп шығарады.',
  },
  'Pinned reminder': { zh: '置顶提醒', ru: 'Закрепленное напоминание', ko: '고정 알림', tr: 'Sabit hatırlatma', ar: 'تذكير مثبت', kk: 'Бекітілген еске салғыш' },
  'Start with a quick update, request, or question.': {
    zh: '先发一个简短更新、请求或问题。',
    ru: 'Начните с короткого обновления, просьбы или вопроса.',
    ko: '짧은 업데이트, 요청, 질문으로 시작하세요.',
    tr: 'Kısa bir güncelleme, istek veya soruyla başlayın.',
    ar: 'ابدأ بتحديث سريع أو طلب أو سؤال.',
    kk: 'Қысқа жаңарту, өтініш немесе сұрақтан бастаңыз.',
  },
  'Attach a document': { zh: '附加文件', ru: 'Прикрепить документ', ko: '문서 첨부', tr: 'Belge ekle', ar: 'إرفاق مستند', kk: 'Құжат тіркеу' },
  'Document upload lives in the AI organizer': { zh: '文件上传在 AI 整理器中', ru: 'Загрузка документов находится в AI-органайзере', ko: '문서 업로드는 AI 정리 도구에 있습니다', tr: 'Belge yükleme AI düzenleyicide', ar: 'رفع المستندات موجود في منظم AI', kk: 'Құжат жүктеу AI реттеушісінде' },
  'Pinned family info updated.': { zh: '家庭置顶信息已更新。', ru: 'Закрепленная семейная информация обновлена.', ko: '고정 가족 정보가 업데이트되었습니다.', tr: 'Sabit aile bilgisi güncellendi.', ar: 'تم تحديث معلومات العائلة المثبتة.', kk: 'Бекітілген отбасылық ақпарат жаңартылды.' },
  'Message sent.': { zh: '消息已发送。', ru: 'Сообщение отправлено.', ko: '메시지가 전송되었습니다.', tr: 'Mesaj gönderildi.', ar: 'تم إرسال الرسالة.', kk: 'Хабарлама жіберілді.' },
  'Could not send message.': { zh: '无法发送消息。', ru: 'Не удалось отправить сообщение.', ko: '메시지를 보낼 수 없습니다.', tr: 'Mesaj gönderilemedi.', ar: 'تعذر إرسال الرسالة.', kk: 'Хабарлама жіберілмеді.' },
  'CareLoop created': { zh: 'CareLoop 已创建', ru: 'CareLoop создал', ko: 'CareLoop가 생성한 작업:', tr: 'CareLoop oluşturdu:', ar: 'أنشأ CareLoop', kk: 'CareLoop жасады:' },
  'task from chat.': { zh: '个来自聊天的任务。', ru: 'задачу из чата.', ko: '개의 채팅 작업', tr: 'sohbet görevi.', ar: 'مهمة من الدردشة.', kk: 'чаттан тапсырма.' },
  'tasks from chat.': { zh: '个来自聊天的任务。', ru: 'задач из чата.', ko: '개의 채팅 작업', tr: 'sohbet görevi.', ar: 'مهام من الدردشة.', kk: 'чаттан тапсырма.' },
  'Save Task': { zh: '保存任务', ru: 'Сохранить задачу', ko: '작업 저장', tr: 'Görevi kaydet', ar: 'حفظ المهمة', kk: 'Тапсырманы сақтау' },
  'Cancel Edit': { zh: '取消编辑', ru: 'Отменить правку', ko: '편집 취소', tr: 'Düzenlemeyi iptal et', ar: 'إلغاء التعديل', kk: 'Өңдеуден бас тарту' },
  'Edit Task': { zh: '编辑任务', ru: 'Редактировать задачу', ko: '작업 편집', tr: 'Görevi düzenle', ar: 'تعديل المهمة', kk: 'Тапсырманы өңдеу' },
  'Delete Task': { zh: '删除任务', ru: 'Удалить задачу', ko: '작업 삭제', tr: 'Görevi sil', ar: 'حذف المهمة', kk: 'Тапсырманы жою' },
  'Reassign...': { zh: '重新分配……', ru: 'Переназначить...', ko: '재배정...', tr: 'Yeniden ata...', ar: 'إعادة التعيين...', kk: 'Қайта тағайындау...' },
  'No tasks found': { zh: '没有找到任务', ru: 'Задачи не найдены', ko: '작업이 없습니다', tr: 'Görev bulunamadı', ar: 'لم يتم العثور على مهام', kk: 'Тапсырма табылмады' },
  'Try changing the filter or create a new task!': { zh: '可以更改筛选器或创建新任务。', ru: 'Попробуйте изменить фильтр или создать новую задачу.', ko: '필터를 바꾸거나 새 작업을 만들어 보세요.', tr: 'Filtreyi değiştirin veya yeni bir görev oluşturun.', ar: 'جرّب تغيير الفلتر أو إنشاء مهمة جديدة.', kk: 'Сүзгіні өзгертіп көріңіз немесе жаңа тапсырма жасаңыз.' },
  'Add New Chores': { zh: '添加新照护事项', ru: 'Добавить новые дела', ko: '새 돌봄 일 추가', tr: 'Yeni bakım işi ekle', ar: 'إضافة مهام رعاية جديدة', kk: 'Жаңа күтім шаруасын қосу' },
  'Free plan task limit': { zh: '免费版任务上限', ru: 'Лимит задач бесплатного тарифа', ko: '무료 플랜 작업 한도', tr: 'Ücretsiz plan görev sınırı', ar: 'حد المهام في الخطة المجانية', kk: 'Тегін жоспар тапсырма шегі' },
  'family tasks used.': { zh: '个家庭任务已使用。', ru: 'семейных задач использовано.', ko: '개의 가족 작업 사용됨', tr: 'aile görevi kullanıldı.', ar: 'مهام عائلية مستخدمة.', kk: 'отбасылық тапсырма қолданылды.' },
  'Upgrade': { zh: '升级', ru: 'Обновить', ko: '업그레이드', tr: 'Yükselt', ar: 'ترقية', kk: 'Жаңарту' },
  'Caregiving Task Name': { zh: '照护任务名称', ru: 'Название задачи ухода', ko: '돌봄 작업 이름', tr: 'Bakım görevi adı', ar: 'اسم مهمة الرعاية', kk: 'Күтім тапсырмасының атауы' },
  'e.g. Call elder, Pick up groceries, Drive to appointment': {
    zh: '例如：给长辈打电话、买菜、开车去预约',
    ru: 'например: позвонить старшему, купить продукты, отвезти на встречу',
    ko: '예: 어르신께 전화, 장보기, 예약 장소까지 운전',
    tr: 'örn. yaşlıyı ara, alışverişi al, randevuya götür',
    ar: 'مثل: الاتصال بكبير السن، شراء الأغراض، التوصيل إلى الموعد',
    kk: 'мысалы: егде адамға қоңырау шалу, азық-түлік алу, кездесуге апару',
  },
  'Assign Family Member (Optional)': { zh: '分配家人（可选）', ru: 'Назначить члена семьи (необязательно)', ko: '가족 배정(선택)', tr: 'Aile üyesi ata (isteğe bağlı)', ar: 'تعيين فرد من العائلة (اختياري)', kk: 'Отбасы мүшесін тағайындау (міндетті емес)' },
  'Leave unassigned (Family can volunteer)': { zh: '不分配（家人可自愿）', ru: 'Оставить без назначения (семья может откликнуться)', ko: '미배정(가족이 자원 가능)', tr: 'Atanmamış bırak (aile gönüllü olabilir)', ar: 'تركها بدون تعيين (يمكن للعائلة التطوع)', kk: 'Тағайындамау (отбасы ерікті бола алады)' },
  'Due Date': { zh: '截止日期', ru: 'Срок', ko: '기한', tr: 'Bitiş tarihi', ar: 'تاريخ الاستحقاق', kk: 'Мерзімі' },
  'Adding Task...': { zh: '正在添加任务……', ru: 'Добавляем задачу...', ko: '작업 추가 중...', tr: 'Görev ekleniyor...', ar: 'جارٍ إضافة المهمة...', kk: 'Тапсырма қосылуда...' },
  'Task Limit Reached': { zh: '已达到任务上限', ru: 'Лимит задач достигнут', ko: '작업 한도 도달', tr: 'Görev sınırına ulaşıldı', ar: 'تم الوصول إلى حد المهام', kk: 'Тапсырма шегіне жетті' },
  'Save Family Task': { zh: '保存家庭任务', ru: 'Сохранить семейную задачу', ko: '가족 작업 저장', tr: 'Aile görevini kaydet', ar: 'حفظ مهمة العائلة', kk: 'Отбасылық тапсырманы сақтау' },
  'Pricing region': { zh: '价格地区', ru: 'Регион цены', ko: '가격 지역', tr: 'Fiyat bölgesi', ar: 'منطقة التسعير', kk: 'Баға аймағы' },
  'United States': { zh: '美国', ru: 'США', ko: '미국', tr: 'Amerika Birleşik Devletleri', ar: 'الولايات المتحدة', kk: 'АҚШ' },
  'China': { zh: '中国', ru: 'Китай', ko: '중국', tr: 'Çin', ar: 'الصين', kk: 'Қытай' },
  'Korea': { zh: '韩国', ru: 'Корея', ko: '한국', tr: 'Kore', ar: 'كوريا', kk: 'Корея' },
  'Kazakhstan': { zh: '哈萨克斯坦', ru: 'Казахстан', ko: '카자흐스탄', tr: 'Kazakistan', ar: 'كازاخستان', kk: 'Қазақстан' },
  'Egypt': { zh: '埃及', ru: 'Египет', ko: '이집트', tr: 'Mısır', ar: 'مصر', kk: 'Мысыр' },
  'Turkey': { zh: '土耳其', ru: 'Турция', ko: '튀르키예', tr: 'Türkiye', ar: 'تركيا', kk: 'Түркия' },
  'Regional checkout links can be connected in Stripe. Until then, checkout may open the default CareLoop payment link.': {
    zh: '可以在 Stripe 中连接地区专属结账链接。在此之前，结账可能会打开默认的 CareLoop 付款链接。',
    ru: 'Региональные ссылки оплаты можно подключить в Stripe. Пока их нет, оплата может открыть стандартную ссылку CareLoop.',
    ko: '지역별 결제 링크는 Stripe에서 연결할 수 있습니다. 그 전까지는 기본 CareLoop 결제 링크가 열릴 수 있습니다.',
    tr: 'Bölgesel ödeme bağlantıları Stripe’ta bağlanabilir. O zamana kadar ödeme varsayılan CareLoop ödeme bağlantısını açabilir.',
    ar: 'يمكن ربط روابط الدفع الإقليمية في Stripe. حتى ذلك الحين، قد يفتح الدفع رابط CareLoop الافتراضي.',
    kk: 'Аймақтық төлем сілтемелерін Stripe-та қосуға болады. Оған дейін төлем әдепкі CareLoop төлем сілтемесін ашуы мүмкін.',
  },
});

Object.assign(translations, {
  "Stay connected with Lao Zhang's daily health & happiness without caregiver task management.": {
    zh: '轻松了解 Lao Zhang 每天的健康与心情，不需要管理照护任务。',
    ru: 'Оставайтесь на связи с ежедневным самочувствием Lao Zhang без управления задачами ухода.',
    ko: '돌봄 작업 관리는 빼고 Lao Zhang의 매일 건강과 기분을 편하게 확인하세요.',
    tr: 'Bakım görevi yönetimi olmadan Lao Zhang’ın günlük sağlığı ve mutluluğuyla bağlantıda kalın.',
    ar: 'ابقَ على اتصال بصحة Lao Zhang وسعادته اليومية دون إدارة مهام الرعاية.',
    kk: 'Күтім тапсырмаларын басқармай-ақ Lao Zhang-ның күнделікті денсаулығы мен көңіл күйінен хабардар болыңыз.',
  },
  "CareLoop assists your family's coordination. Keep everyone synchronized, up to date, and prepared for daily care tasks.": {
    zh: 'CareLoop 帮助你的家庭协调照护。让每个人同步、了解最新情况，并准备好处理每日照护任务。',
    ru: 'CareLoop помогает семье координировать уход. Все остаются синхронизированными, в курсе и готовыми к ежедневным задачам.',
    ko: 'CareLoop가 가족의 돌봄 조율을 돕습니다. 모두가 같은 정보를 보고 매일의 돌봄을 준비할 수 있습니다.',
    tr: 'CareLoop ailenizin koordinasyonuna yardımcı olur. Herkes senkronize, güncel ve günlük bakım görevlerine hazır kalır.',
    ar: 'يساعد CareLoop عائلتك على تنسيق الرعاية. يبقى الجميع متزامنين ومطلعين ومستعدين لمهام الرعاية اليومية.',
    kk: 'CareLoop отбасыңыздың үйлестіруіне көмектеседі. Барлығы бірдей ақпаратта болып, күнделікті күтім тапсырмаларына дайын тұрады.',
  },
  'Click "Generate AI Summary" above to let CareLoop compile today\'s appointments, medication updates, and task lists into an actionable brief!': {
    zh: '点击上方“生成 AI 总结”，让 CareLoop 把今天的预约、用药更新和任务清单整理成可执行简报。',
    ru: 'Нажмите «Создать AI-сводку» выше, чтобы CareLoop собрал встречи, лекарства и задачи на сегодня в практичную сводку.',
    ko: '위의 “AI 요약 생성”을 눌러 오늘의 예약, 복약 업데이트, 작업 목록을 실행 가능한 브리핑으로 정리하세요.',
    tr: 'Yukarıdaki “AI özeti oluştur” seçeneğiyle CareLoop’un bugünkü randevuları, ilaç güncellemelerini ve görev listesini uygulanabilir bir özete dönüştürmesini sağlayın.',
    ar: 'اضغط على "إنشاء ملخص AI" أعلاه ليجمع CareLoop مواعيد اليوم وتحديثات الأدوية وقوائم المهام في موجز عملي.',
    kk: 'Жоғарыдағы “AI қорытындысын жасау” түймесін басып, CareLoop бүгінгі кездесулерді, дәрі жаңартуларын және тапсырмаларды әрекетке дайын қысқаша мәліметке жинасын.',
  },
  'No medications configured yet.': { zh: '还没有设置用药。', ru: 'Лекарства еще не настроены.', ko: '아직 설정된 약이 없습니다.', tr: 'Henüz ilaç ayarlanmadı.', ar: 'لم يتم إعداد أدوية بعد.', kk: 'Дәрілер әлі бапталмаған.' },
  'No upcoming appointments assigned to you.': { zh: '没有分配给你的即将到来的预约。', ru: 'У вас нет назначенных предстоящих встреч.', ko: '나에게 배정된 예정 예약이 없습니다.', tr: 'Size atanmış yaklaşan randevu yok.', ar: 'لا توجد مواعيد قادمة مسندة إليك.', kk: 'Сізге тағайындалған алдағы кездесу жоқ.' },
  'All assigned responsibilities are covered.': { zh: '所有已分配事项都已处理。', ru: 'Все назначенные обязанности закрыты.', ko: '배정된 책임이 모두 처리되었습니다.', tr: 'Atanan tüm sorumluluklar tamamlandı.', ar: 'تمت تغطية كل المسؤوليات المسندة.', kk: 'Барлық тағайындалған міндеттер қамтылды.' },
  'Buy the groceries or food items requested in the check-in': {
    zh: '购买问候中提到的食品或日用品',
    ru: 'Купить продукты или еду, о которых попросили в проверке',
    ko: '체크인에서 요청한 장보기 또는 음식 구매',
    tr: 'Kontrolde istenen market veya yiyecekleri satın al',
    ar: 'شراء الأغراض أو الطعام المطلوب في الاطمئنان',
    kk: 'Хабарласуда сұралған азық-түлік немесе тағамдарды сатып алу',
  },
  'Check the prescription or medication request with the elder': {
    zh: '和长辈确认处方或用药需求',
    ru: 'Уточнить у пожилого человека запрос по рецепту или лекарствам',
    ko: '어르신과 처방 또는 약 요청 확인',
    tr: 'Reçete veya ilaç isteğini yaşlı kişiyle kontrol et',
    ar: 'تأكيد طلب الوصفة أو الدواء مع كبير السن',
    kk: 'Егде адаммен рецепт немесе дәрі сұрауын тексеру',
  },
  'Arrange transportation or scheduling support': {
    zh: '安排交通或日程支持',
    ru: 'Организовать транспорт или помощь с расписанием',
    ko: '이동 또는 일정 지원安排',
    tr: 'Ulaşım veya planlama desteği ayarla',
    ar: 'ترتيب المواصلات أو دعم الجدولة',
    kk: 'Көлік немесе жоспарлау көмегін ұйымдастыру',
  },
  'Make a short friendly call or visit': {
    zh: '打一个简短温暖的电话或探望',
    ru: 'Сделать короткий дружеский звонок или визит',
    ko: '짧고 따뜻한 전화나 방문하기',
    tr: 'Kısa ve dostça bir arama ya da ziyaret yap',
    ar: 'إجراء مكالمة أو زيارة قصيرة ولطيفة',
    kk: 'Қысқа жылы қоңырау шалу немесе барып қайту',
  },
  'Send a warm family check-in and ask what would make today easier': {
    zh: '发送温暖的家庭问候，询问今天怎样会更轻松',
    ru: 'Отправить теплую семейную проверку и спросить, что облегчит день',
    ko: '따뜻한 가족 안부를 보내고 오늘 무엇이 도움이 될지 묻기',
    tr: 'Sıcak bir aile kontrolü gönder ve bugünü neyin kolaylaştıracağını sor',
    ar: 'إرسال اطمئنان عائلي دافئ والسؤال عمّا يجعل اليوم أسهل',
    kk: 'Жылы отбасылық хабарлама жіберіп, бүгін не жеңілдететінін сұрау',
  },
  'Ask a caregiver to check in kindly and help the elder decide whether to contact a healthcare professional.': {
    zh: '请照护者温和问候，并帮助长辈判断是否需要联系医疗专业人员。',
    ru: 'Попросите помощника мягко проверить самочувствие и помочь решить, нужно ли связаться с медицинским специалистом.',
    ko: '돌봄 제공자가 부드럽게 확인하고 의료 전문가에게 연락할지 판단하도록 도와주세요.',
    tr: 'Bir bakıcıdan nazikçe kontrol etmesini ve sağlık uzmanıyla görüşmenin gerekip gerekmediğine karar vermeye yardım etmesini isteyin.',
    ar: 'اطلب من مقدم رعاية الاطمئنان بلطف ومساعدة كبير السن على تحديد ما إذا كان يجب التواصل مع مختص صحي.',
    kk: 'Күтушіден жайлап хабарласып, медицина маманына жүгіну керек пе екенін шешуге көмектесуін сұраңыз.',
  },
  'Offer a short, low-pressure activity such as a call, music, tea, or a few minutes outside.': {
    zh: '提供一个轻松短活动，例如电话、音乐、喝茶或到外面待几分钟。',
    ru: 'Предложите короткое занятие без давления: звонок, музыка, чай или несколько минут на улице.',
    ko: '전화, 음악, 차, 잠깐의 산책처럼 부담 없는 짧은 활동을 제안하세요.',
    tr: 'Arama, müzik, çay veya dışarıda birkaç dakika gibi kısa ve baskısız bir etkinlik önerin.',
    ar: 'اقترح نشاطًا قصيرًا بلا ضغط مثل مكالمة أو موسيقى أو شاي أو دقائق قليلة في الخارج.',
    kk: 'Қоңырау, музыка, шай немесе далада бірнеше минут сияқты қысқа әрі қысымсыз әрекет ұсыныңыз.',
  },
  'Confirm who in the family can help, then update the shared CareLoop board.': {
    zh: '确认家里谁能帮忙，然后更新共享 CareLoop 看板。',
    ru: 'Уточните, кто из семьи может помочь, затем обновите общую доску CareLoop.',
    ko: '가족 중 누가 도울 수 있는지 확인한 뒤 공유 CareLoop 보드를 업데이트하세요.',
    tr: 'Ailede kimin yardım edebileceğini doğrulayın, sonra ortak CareLoop panosunu güncelleyin.',
    ar: 'أكد من يستطيع المساعدة من العائلة، ثم حدّث لوحة CareLoop المشتركة.',
    kk: 'Отбасында кім көмектесе алатынын растаңыз, содан кейін ортақ CareLoop тақтасын жаңартыңыз.',
  },
  "Thanks for sharing this update. CareLoop Companion found a few practical ways the family can help, while keeping the elder's experience warm, short, and low-pressure.": {
    zh: '谢谢分享这条更新。CareLoop 陪伴助手找到了一些家人可以实际帮忙的方式，同时让长辈的体验保持温暖、简短、无压力。',
    ru: 'Спасибо за обновление. CareLoop Companion нашел несколько практичных способов, как семья может помочь, сохраняя общение теплым, коротким и без давления.',
    ko: '업데이트를 공유해 주셔서 감사합니다. CareLoop Companion이 가족이 실제로 도울 방법을 찾았고, 어르신에게는 따뜻하고 짧고 부담 없는 경험을 유지합니다.',
    tr: 'Bu güncellemeyi paylaştığınız için teşekkürler. CareLoop Companion, yaşlı kişi için sıcak, kısa ve baskısız bir deneyim korurken ailenin yardım edebileceği pratik yollar buldu.',
    ar: 'شكرًا لمشاركة هذا التحديث. وجد CareLoop Companion طرقًا عملية يمكن للعائلة المساعدة بها، مع إبقاء تجربة كبير السن دافئة وقصيرة وبدون ضغط.',
    kk: 'Бұл жаңартумен бөліскеніңізге рақмет. CareLoop Companion отбасы көмектесе алатын бірнеше нақты жол тапты және егде адамға жылы, қысқа, қысымсыз тәжірибе сақтайды.',
  },
  'Keep the conversation friendly and brief, and avoid pressuring the elder to respond if they seem tired.': {
    zh: '保持对话友好简短；如果长辈看起来累了，不要催促回应。',
    ru: 'Сохраняйте разговор дружелюбным и коротким, не давите на пожилого человека, если он выглядит уставшим.',
    ko: '대화는 친근하고 짧게 유지하고, 어르신이 피곤해 보이면 답을 재촉하지 마세요.',
    tr: 'Konuşmayı dostça ve kısa tutun; yaşlı kişi yorgun görünüyorsa yanıt vermesi için baskı yapmayın.',
    ar: 'اجعل الحديث ودودًا وقصيرًا، ولا تضغط على كبير السن للرد إذا بدا متعبًا.',
    kk: 'Әңгімені жылы әрі қысқа ұстаңыз; егде адам шаршағандай болса, жауап беруге қысым жасамаңыз.',
  },
  'Review uploaded document image and enter confirmed care items': {
    zh: '查看上传的文件图片，并录入已确认的照护事项',
    ru: 'Просмотреть загруженное изображение документа и внести подтвержденные пункты ухода',
    ko: '업로드한 문서 이미지를 확인하고 확정된 돌봄 항목 입력',
    tr: 'Yüklenen belge görselini incele ve doğrulanmış bakım maddelerini gir',
    ar: 'مراجعة صورة المستند المرفوع وإدخال عناصر الرعاية المؤكدة',
    kk: 'Жүктелген құжат суретін қарап, расталған күтім тармақтарын енгізу',
  },
  'Review note with family and confirm next care steps': {
    zh: '和家人一起查看笔记，并确认下一步照护安排',
    ru: 'Просмотреть заметку с семьей и подтвердить следующие шаги ухода',
    ko: '가족과 메모를 검토하고 다음 돌봄 단계 확인',
    tr: 'Notu aileyle incele ve sonraki bakım adımlarını doğrula',
    ar: 'مراجعة الملاحظة مع العائلة وتأكيد خطوات الرعاية التالية',
    kk: 'Жазбаны отбасымен қарап, келесі күтім қадамдарын растау',
  },
  'Medication from note': { zh: '笔记中的药物', ru: 'Лекарство из заметки', ko: '메모의 약', tr: 'Notta geçen ilaç', ar: 'دواء من الملاحظة', kk: 'Жазбадағы дәрі' },
  'Review dosage in note': { zh: '查看笔记中的剂量', ru: 'Проверить дозировку в заметке', ko: '메모에서 용량 확인', tr: 'Notta dozu kontrol et', ar: 'مراجعة الجرعة في الملاحظة', kk: 'Жазбадағы дозаны тексеру' },
  'Twice daily': { zh: '每日两次', ru: 'Два раза в день', ko: '하루 두 번', tr: 'Günde iki kez', ar: 'مرتين يوميًا', kk: 'Күніне екі рет' },
  'Once daily': { zh: '每日一次', ru: 'Один раз в день', ko: '하루 한 번', tr: 'Günde bir kez', ar: 'مرة يوميًا', kk: 'Күніне бір рет' },
  'Review frequency in note': { zh: '查看笔记中的频率', ru: 'Проверить частоту в заметке', ko: '메모에서 빈도 확인', tr: 'Notta sıklığı kontrol et', ar: 'مراجعة التكرار في الملاحظة', kk: 'Жазбадағы жиілікті тексеру' },
  'Clinic Follow-up': { zh: '门诊复诊', ru: 'Повторный визит в клинику', ko: '병원 후속 방문', tr: 'Klinik takibi', ar: 'متابعة في العيادة', kk: 'Емханадағы бақылау' },
  'CareLoop update:': { zh: 'CareLoop 更新：', ru: 'Обновление CareLoop:', ko: 'CareLoop 업데이트:', tr: 'CareLoop güncellemesi:', ar: 'تحديث CareLoop:', kk: 'CareLoop жаңартуы:' },
  'open caregiving task': { zh: '个未完成照护任务', ru: 'открытая задача ухода', ko: '개의 열린 돌봄 작업', tr: 'açık bakım görevi', ar: 'مهمة رعاية مفتوحة', kk: 'ашық күтім тапсырмасы' },
  'open caregiving tasks': { zh: '个未完成照护任务', ru: 'открытых задач ухода', ko: '개의 열린 돌봄 작업', tr: 'açık bakım görevi', ar: 'مهام رعاية مفتوحة', kk: 'ашық күтім тапсырмасы' },
  'appointment on the shared calendar': { zh: '个共享日历中的预约', ru: 'встреча в общем календаре', ko: '개의 공유 캘린더 예약', tr: 'ortak takvimde randevu', ar: 'موعد في التقويم المشترك', kk: 'ортақ күнтізбедегі кездесу' },
  'appointments on the shared calendar': { zh: '个共享日历中的预约', ru: 'встреч в общем календаре', ko: '개의 공유 캘린더 예약', tr: 'ortak takvimde randevu', ar: 'مواعيد في التقويم المشترك', kk: 'ортақ күнтізбедегі кездесу' },
  'medication reminder configured': { zh: '个用药提醒已设置', ru: 'напоминание о лекарстве настроено', ko: '개의 복약 알림 설정됨', tr: 'ilaç hatırlatması ayarlı', ar: 'تذكير دواء مُعدّ', kk: 'дәрі еске салғышы бапталған' },
  'medication reminders configured': { zh: '个用药提醒已设置', ru: 'напоминаний о лекарствах настроено', ko: '개의 복약 알림 설정됨', tr: 'ilaç hatırlatması ayarlı', ar: 'تذكيرات دواء مُعدّة', kk: 'дәрі еске салғышы бапталған' },
  'Information is user-provided and should be verified with healthcare professionals.': {
    zh: '信息由用户提供，应与医疗专业人员确认。',
    ru: 'Информация предоставлена пользователями и должна быть проверена медицинскими специалистами.',
    ko: '정보는 사용자가 제공한 것이며 의료 전문가와 확인해야 합니다.',
    tr: 'Bilgiler kullanıcı tarafından sağlanır ve sağlık uzmanlarıyla doğrulanmalıdır.',
    ar: 'المعلومات مقدمة من المستخدمين ويجب التحقق منها مع مختصين صحيين.',
    kk: 'Ақпаратты пайдаланушылар енгізеді және оны медицина мамандарымен тексеру керек.',
  },
  'Family Love & Cheer Board': {
    zh: '家庭关爱与鼓励板',
    ru: 'Доска семейной поддержки',
    ko: '가족 응원 게시판',
    tr: 'Aile sevgi ve destek panosu',
    ar: 'لوحة محبة وتشجيع العائلة',
    kk: 'Отбасылық жылы қолдау тақтасы',
  },
  'Connect all children with Lao Zhang through warm messages & daily cheer.': {
    zh: '用温暖留言和每日鼓励，让所有孩子都和 Lao Zhang 保持联系。',
    ru: 'Связывайте всех детей с Lao Zhang через теплые сообщения и ежедневную поддержку.',
    ko: '따뜻한 메시지와 매일의 응원으로 모든 자녀가 Lao Zhang과 연결되게 합니다.',
    tr: 'Sıcak mesajlar ve günlük destekle tüm çocukları Lao Zhang ile bağlantıda tutun.',
    ar: 'اربط جميع الأبناء بـ Lao Zhang من خلال رسائل دافئة وتشجيع يومي.',
    kk: 'Жылы хабарламалар мен күнделікті қолдау арқылы барлық балаларды Lao Zhang-пен байланыстырыңыз.',
  },
  'Message': { zh: '条消息', ru: 'сообщение', ko: '개 메시지', tr: 'mesaj', ar: 'رسالة', kk: 'хабарлама' },
  '1-Click Fast Cheer Notes:': {
    zh: '一键快速鼓励：',
    ru: 'Быстрые сообщения поддержки в один клик:',
    ko: '한 번에 보내는 빠른 응원:',
    tr: 'Tek tıkla hızlı destek notları:',
    ar: 'رسائل تشجيع سريعة بنقرة واحدة:',
    kk: 'Бір басумен жылдам қолдау жазбалары:',
  },
  'Thinking of you Dad! Hope your morning walk was sunny.': {
    zh: '爸爸，想着你呢！希望你今天早上的散步阳光很好。',
    ru: 'Папа, думаем о тебе! Надеемся, утренняя прогулка была солнечной.',
    ko: '아빠 생각하고 있어요! 아침 산책이 햇살 가득했길 바라요.',
    tr: 'Seni düşünüyoruz baba! Umarım sabah yürüyüşün güneşli geçmiştir.',
    ar: 'نفكر بك يا أبي! نتمنى أن تكون نزهتك الصباحية مشرقة.',
    kk: 'Әке, сізді ойлап жүрміз! Таңғы серуеніңіз шуақты болды деп үміттенеміз.',
  },
  'Morning Walk Cheer': { zh: '晨间散步鼓励', ru: 'Поддержка после утренней прогулки', ko: '아침 산책 응원', tr: 'Sabah yürüyüşü desteği', ar: 'تشجيع نزهة الصباح', kk: 'Таңғы серуен қолдауы' },
  'Sending big hugs from Chicago! Love you so much!': {
    zh: '从芝加哥送你一个大大的拥抱！非常爱你！',
    ru: 'Большие объятия из Чикаго! Очень тебя любим!',
    ko: '시카고에서 큰 포옹을 보내요! 정말 많이 사랑해요!',
    tr: 'Chicago’dan kocaman sarılıyoruz! Seni çok seviyoruz!',
    ar: 'نرسل لك عناقًا كبيرًا من شيكاغو! نحبك كثيرًا!',
    kk: 'Чикагодан үлкен құшақ жолдаймыз! Сізді қатты жақсы көреміз!',
  },
  'Sending Big Hugs': { zh: '送上大大拥抱', ru: 'Большие объятия', ko: '큰 포옹 보내기', tr: 'Kocaman sarılma gönder', ar: 'إرسال عناق كبير', kk: 'Үлкен құшақ жіберу' },
  'Remember to enjoy your afternoon tea, Lao Zhang!': {
    zh: 'Lao Zhang，记得享受下午茶哦！',
    ru: 'Lao Zhang, не забудьте насладиться послеобеденным чаем!',
    ko: 'Lao Zhang, 오후 차 시간을 즐기는 것 잊지 마세요!',
    tr: 'Lao Zhang, öğleden sonra çayının tadını çıkarmayı unutma!',
    ar: 'Lao Zhang، لا تنسَ الاستمتاع بشاي بعد الظهر!',
    kk: 'Lao Zhang, түстен кейінгі шайыңыздан ләззат алуды ұмытпаңыз!',
  },
  'Afternoon Tea Reminder': { zh: '下午茶提醒', ru: 'Напоминание о чае', ko: '오후 차 알림', tr: 'Öğleden sonra çayı hatırlatması', ar: 'تذكير شاي بعد الظهر', kk: 'Түстен кейінгі шай еске салғышы' },
  'Write a sweet note or update for Lao Zhang & the family...': {
    zh: '给 Lao Zhang 和家人写一条温暖留言或更新……',
    ru: 'Напишите теплую записку или обновление для Lao Zhang и семьи...',
    ko: 'Lao Zhang과 가족에게 따뜻한 메모나 업데이트를 남기세요...',
    tr: 'Lao Zhang ve aile için tatlı bir not ya da güncelleme yazın...',
    ar: 'اكتب ملاحظة لطيفة أو تحديثًا لـ Lao Zhang والعائلة...',
    kk: 'Lao Zhang пен отбасыға жылы жазба немесе жаңарту жазыңыз...',
  },
  'Post': { zh: '发布', ru: 'Опубликовать', ko: '게시', tr: 'Paylaş', ar: 'نشر', kk: 'Жариялау' },
  'Loading family messages...': { zh: '正在加载家庭消息……', ru: 'Загружаем семейные сообщения...', ko: '가족 메시지 불러오는 중...', tr: 'Aile mesajları yükleniyor...', ar: 'جارٍ تحميل رسائل العائلة...', kk: 'Отбасылық хабарламалар жүктелуде...' },
  'Family Observer': { zh: '家庭观察者', ru: 'Наблюдатель семьи', ko: '가족 관찰자', tr: 'Aile gözlemcisi', ar: 'مراقب من العائلة', kk: 'Отбасы бақылаушысы' },
  'No notes posted yet. Be the first to post a warm message!': {
    zh: '还没有留言。来发布第一条温暖消息吧！',
    ru: 'Заметок пока нет. Станьте первым, кто отправит теплое сообщение!',
    ko: '아직 게시된 메모가 없습니다. 첫 따뜻한 메시지를 남겨 보세요!',
    tr: 'Henüz not yok. İlk sıcak mesajı siz paylaşın!',
    ar: 'لا توجد ملاحظات بعد. كن أول من ينشر رسالة دافئة!',
    kk: 'Әзірге жазба жоқ. Алғашқы жылы хабарламаны сіз жазыңыз!',
  },
});

const reverseTranslations = new Map<string, string>();
const normalizedReverseTranslations = new Map<string, string>();

const normalizeLookupText = (value: string) => value
  .replace(/\s+/g, ' ')
  .replace(/[“”]/g, '"')
  .replace(/[‘’]/g, "'")
  .trim();

Object.entries(translations).forEach(([english, translated]) => {
  reverseTranslations.set(english, english);
  normalizedReverseTranslations.set(normalizeLookupText(english), english);
  Object.values(translated).forEach((value) => {
    if (value) {
      reverseTranslations.set(value, english);
      normalizedReverseTranslations.set(normalizeLookupText(value), english);
    }
  });
});

interface I18nContextValue {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(languageStorageKey);
    return saved === 'zh' || saved === 'ru' || saved === 'ko' || saved === 'tr' || saved === 'ar' || saved === 'kk' || saved === 'en' ? saved : 'en';
  });

  const setLanguage = (nextLanguage: LanguageCode) => {
    localStorage.setItem(languageStorageKey, nextLanguage);
    setLanguageState(nextLanguage);
  };

  const value = useMemo<I18nContextValue>(() => ({
    language,
    setLanguage,
    t: (text: string) => translateText(text, language),
  }), [language]);

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    window.dispatchEvent(new CustomEvent('careloop-language-change'));
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within LanguageProvider');
  return context;
}

export function translateText(text: string, language: LanguageCode) {
  const normalizedText = normalizeLookupText(text);
  if (language === 'en') {
    return reverseTranslations.get(text) || normalizedReverseTranslations.get(normalizedText) || text;
  }
  const english = reverseTranslations.get(text) || normalizedReverseTranslations.get(normalizedText) || text;
  const exact = translations[english]?.[language];
  if (exact) return exact;

  let replaced = english;
  Object.keys(translations)
    .sort((a, b) => b.length - a.length)
    .forEach((source) => {
      const translated = translations[source]?.[language];
      if (!translated || !replaced.includes(source)) return;
      replaced = replaced.split(source).join(translated);
    });
  return replaced;
}

const translateWithWhitespace = (value: string, language: LanguageCode) => {
  const leading = value.match(/^\s*/)?.[0] || '';
  const trailing = value.match(/\s*$/)?.[0] || '';
  const trimmed = value.trim();
  if (!trimmed) return value;
  const translated = translateText(trimmed, language);
  return `${leading}${translated}${trailing}`;
};

const translateElement = (root: ParentNode, language: LanguageCode) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT'].includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      return node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  textNodes.forEach((node) => {
    const current = node.textContent || '';
    const next = translateWithWhitespace(current, language);
    if (next !== current) node.textContent = next;
  });

  if (root instanceof Element) {
    translateAttributes(root, language);
    root.querySelectorAll('[placeholder], [aria-label], [title]').forEach((element) => translateAttributes(element, language));
  }
};

const translateAttributes = (element: Element, language: LanguageCode) => {
  ['placeholder', 'aria-label', 'title'].forEach((attribute) => {
    const current = element.getAttribute(attribute);
    if (!current) return;
    const next = translateText(current, language);
    if (next !== current) element.setAttribute(attribute, next);
  });
};

export function LanguageAutoTranslate({ children }: { children: ReactNode }) {
  const { language } = useI18n();

  useEffect(() => {
    const applyTranslations = () => translateElement(document.body, language);
    applyTranslations();

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
            translateElement(node.parentNode || document.body, language);
          }
        });
        if (mutation.type === 'characterData' && mutation.target.parentNode) {
          translateElement(mutation.target.parentNode, language);
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    window.addEventListener('careloop-language-change', applyTranslations);
    return () => {
      observer.disconnect();
      window.removeEventListener('careloop-language-change', applyTranslations);
    };
  }, [language]);

  return <>{children}</>;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useI18n();

  return (
    <label className={`inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-white/90 px-3 py-2 shadow-sm ${compact ? 'text-xs' : 'text-sm'} font-black text-purple-950`}>
      <span>{t('Language')}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as LanguageCode)}
        className="rounded-lg border border-teal-100 bg-teal-50 px-2 py-1 font-bold text-teal-950 outline-none focus:ring-2 focus:ring-purple-300"
        aria-label={t('Language')}
      >
        {(Object.keys(languageLabels) as LanguageCode[]).map((code) => (
          <option key={code} value={code}>{languageLabels[code]}</option>
        ))}
      </select>
    </label>
  );
}
