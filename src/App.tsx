
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import './App.css'

type Lang = 'RU' | 'KZ'

type Category = {
  id: string
  slug: string
  name_ru: string
  name_kk: string
}

type Prompt = {
  id: string
  title_ru: string
  title_kk: string
  description_ru: string
  description_kk: string
  content: string
  category_id: string
  prompt_lang: string
  author_id: string
}

const texts = {
  RU: {
    title: 'PROMPT LIBRARY',
    subtitle: 'Ваша приватная библиотека промптов',
    search: 'Поиск промптов...',
    categories: 'Категории',
    all: 'Все промпты',
    add: '+ Добавить промпт',
    favorites: 'Избранное',
    empty: 'Пока нет промптов. Добавьте первый!',
    name: 'Название промпта',
    description: 'Краткое описание',
    content: 'Текст промпта',
    save: 'Сохранить',
    cancel: 'Отмена',
    copy: 'Копировать',
    email: 'Электронная почта',
    password: 'Пароль',
    login: 'Войти',
    register: 'Регистрация',
    logout: 'Выйти',
    copied: 'Скопировано!',
    loading: 'Загрузка...',
    error: 'Ошибка',
    noAccount: 'Нет аккаунта?',
    haveAccount: 'Уже есть аккаунт?',
    private: 'Войдите в свою библиотеку'
  },
  KZ: {
    title: 'PROMPT LIBRARY',
    subtitle: 'Сіздің жеке промпт кітапханаңыз',
    search: 'Промпт іздеу...',
    categories: 'Санаттар',
    all: 'Барлық промпттар',
    add: '+ Промпт қосу',
    favorites: 'Таңдаулылар',
    empty: 'Әзірге промпт жоқ. Біріншісін қосыңыз!',
    name: 'Промпт атауы',
    description: 'Қысқаша сипаттамасы',
    content: 'Промпт мәтіні',
    save: 'Сақтау',
    cancel: 'Болдырмау',
    copy: 'Көшіру',
    email: 'Электрондық пошта',
    password: 'Құпия сөз',
    login: 'Кіру',
    register: 'Тіркелу',
    logout: 'Шығу',
    copied: 'Көшірілді!',
    loading: 'Жүктелуде...',
    error: 'Қате',
    noAccount: 'Аккаунтыңыз жоқ па?',
    haveAccount: 'Аккаунтыңыз бар ма?',
    private: 'Жеке кітапханаңызға кіріңіз'
  }
}

function App() {
  const [lang, setLang] = useState<Lang>('RU')
  const [user, setUser] = useState<any>(null)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [registerMode, setRegisterMode] = useState(false)

  const [categories, setCategories] = useState<Category[]>([])
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [favorites, setFavorites] = useState<string[]>([])

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const t = texts[lang]

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null)
      })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function loadData() {
    if (user) {
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  if (!profileError && profileData) {
    setFullName(profileData.full_name || '')
  }
} else {
  setFullName('')
}

    setLoading(true)
    setError('')

    const { data: categoryData, error: categoryError } =
      await supabase
        .from('categories')
        .select('id, slug, name_ru, name_kk')
        .order('sort_order')

    if (categoryError) {
      setError(categoryError.message)
      setLoading(false)
      return
    }

    setCategories(categoryData || [])

    setCategory("")

    const { data: promptData, error: promptError } =
      await supabase
        .from('prompts')
        .select(`
          id,
          title_ru,
          title_kk,
          description_ru,
          description_kk,
          content,
          category_id,
          prompt_lang,
          author_id
        `)
        .order('created_at', { ascending: false })

    if (promptError) {
  setError(promptError.message)
  setLoading(false)
  return
}

setPrompts(promptData || [])

if (user) {
  const { data: favoritesData, error: favoritesError } = await supabase
    .from('favorites')
    .select('prompt_id')
    .eq('user_id', user.id)

  if (favoritesError) {
    setError(favoritesError.message)
  } else {
    setFavorites((favoritesData || []).map(item => item.prompt_id))
  }
} else {
  setFavorites([])
}

setLoading(false)
}
  useEffect(() => {
  loadData()
}, [user])

  async function handleAuth() {
    setError('')

    if (!email.trim() || !password.trim()) {
      setError('Введите email и пароль')
      return
    }

    setLoading(true)

    const result = registerMode
      ? await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      full_name: fullName.trim()
    }
  }
})
      : await supabase.auth.signInWithPassword({ email, password })

    if (result.error) {
      setError(result.error.message)
    } else if (registerMode && !result.data.session) {
      setError('Регистрация успешна. Подтвердите email и войдите.')
    }

    setLoading(false)
  }

  async function saveProfileName() {
  if (!user) return

  const newName = fullName.trim()

  if (!newName) {
    alert(lang === 'RU' ? 'Введите имя' : 'Атыңызды енгізіңіз')
    return
  }

  setSaving(true)

  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name: newName })
    .eq('id', user.id)
    .select('id, full_name')
    .single()

  if (error) {
    alert('Ошибка сохранения: ' + error.message)
  } else {
    setFullName(data.full_name)
    alert(lang === 'RU' ? 'Имя успешно сохранено!' : 'Атыңыз сәтті сақталды!')
  }

  setSaving(false)
}

  async function toggleFavorite(promptId: string) {
  if (!user) {
  alert(lang === 'RU'
    ? 'Чтобы добавлять промпты в избранное, войдите в аккаунт.'
    : 'Таңдаулыларға қосу үшін аккаунтыңызға кіріңіз.')
  setRegisterMode(false)
  setShowAuth(true)
  return
}

  const isFavorite = favorites.includes(promptId)

  if (isFavorite) {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('prompt_id', promptId)
      .eq('user_id', user.id)

    if (error) {
      setError(error.message)
      return
    }

    setFavorites(old => old.filter(id => id !== promptId))
  } else {
    const { error } = await supabase
      .from('favorites')
      .insert({
        prompt_id: promptId,
        user_id: user.id
      })

    if (error) {
      setError(error.message)
      return
    }

    setFavorites(old => [...old, promptId])
  }
}
  async function deletePrompt(prompt: Prompt) {
  if (!user) return

  const confirmed = window.confirm(
    lang === 'RU'
      ? 'Вы действительно хотите удалить этот промпт?'
      : 'Бұл промптты шынымен жойғыңыз келе ме?'
  )

  if (!confirmed) return

  const { error } = await supabase
    .from('prompts')
    .delete()
    .eq('id', prompt.id)
    .eq('author_id', user.id)

  if (error) {
    setError(error.message)
    return
  }

  setPrompts(current =>
    current.filter(item => item.id !== prompt.id)
  )
}function startEditPrompt(prompt: Prompt) {
  if (!user || prompt.author_id !== user.id) return

  setName(lang === 'RU' ? prompt.title_ru : prompt.title_kk)
  setDescription(
    lang === 'RU'
      ? prompt.description_ru
      : prompt.description_kk
  )
  setContent(prompt.content)
  setCategory(prompt.category_id)
  setEditingPromptId(prompt.id)
  setShowForm(true)
  setError('')
}
  async function savePrompt() {
  if (!name.trim() || !content.trim() || !category || !user) {
    setError('Заполните все обязательные поля')
    return
  }

  setSaving(true)
  setError('')

  const titleRu = name
  const titleKk = name
  const descriptionRu = description
  const descriptionKk = description

  const promptData = {
    title_ru: titleRu,
    title_kk: titleKk,
    description_ru: descriptionRu,
    description_kk: descriptionKk,
    content,
    category_id: category,
    prompt_lang: lang
  }

  let saveError

  if (editingPromptId) {
    const { error } = await supabase
      .from('prompts')
      .update(promptData)
      .eq('id', editingPromptId)
      .eq('author_id', user.id)

    saveError = error
  } else {
    const { error } = await supabase
      .from('prompts')
      .insert({
        ...promptData,
        ai_model: 'Не указан',
        author_id: user.id
      })

    saveError = error
  }

  if (saveError) {
    setError(saveError.message)
  } else {
    setName('')
    setDescription('')
    setContent('')
    setEditingPromptId(null)
    setShowForm(false)
    await loadData()
  }

  setSaving(false)

  }

  async function copyPrompt(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      alert(t.copied)
    } catch {
      setError('Не удалось скопировать текст')
    }
  }

  const filtered = prompts.filter(p => {
    const title = lang === 'RU' ? p.title_ru : p.title_kk
    const desc = lang === 'RU'
      ? p.description_ru
      : p.description_kk

    const matchesSearch =
      `${title} ${desc} ${p.content}`
        .toLowerCase()
        .includes(search.toLowerCase()) 
const matchesCategory =
  !categoryFilter ||
  p.category_id === categoryFilter;
    const matchesFavorites =
      !onlyFavorites || favorites.includes(p.id)

    return matchesSearch && (!categoryFilter ||
      p.category_id === categoryFilter) && matchesFavorites
  })

  if (loading && !user) {
    return <div className="app">{t.loading}</div>
  }

  if (!user && showAuth) {
    return (
      <div className="app">
        <header className="navbar">
          <div className="brand">✦ PROMPT LIBRARY</div>
          <div className="nav-right">
            <button onClick={() => setShowProfile(true)}>
  {lang === 'RU' ? 'Личный кабинет' : 'Жеке кабинет'}
</button>
            <button onClick={() => setLang('KZ')}>ҚАЗ</button>
            <button onClick={() => setLang('RU')}>РУС</button>
          </div>
        </header>

        <main className="main">
          <section className="form">
            <h1>{t.title}</h1>
            <p>{t.private}</p>

            {registerMode && (
  <input
    type="text"
    placeholder={lang === 'RU' ? 'Ваше имя' : 'Атыңыз'}
    value={fullName}
    onChange={(e) => setFullName(e.target.value)}
  />
)}
            <input
              type="email"
              placeholder={t.email}
              value={email}
              onChange={e => setEmail(e.target.value)}
            />

            <input
              type="password"
              placeholder={t.password}
              value={password}
              onChange={e => setPassword(e.target.value)}
            />

            <button className="add" onClick={handleAuth}>
              {registerMode ? t.register : t.login}
            </button>

            <button
              onClick={() => setRegisterMode(!registerMode)}
            >
              {registerMode ? t.haveAccount : t.noAccount}
            </button>

            {error && <p className="empty">{error}</p>}
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">✦ PROMPT LIBRARY</div>

        <div className="nav-right">
  <button onClick={() => setShowProfile(true)}>
    {lang === 'RU' ? 'Личный кабинет' : 'Жеке кабинет'}
  </button>

  <button onClick={() => setLang('KZ')}>ҚАЗ</button>
  <button onClick={() => setLang('RU')}>РУС</button>
  {user ? (
  <button onClick={async () => {
    await supabase.auth.signOut()
    setPrompts([])
    setFavorites([])
  }}>
    {t.logout}
  </button>
) : (
  <button onClick={() => {
    setRegisterMode(false)
    setShowAuth(true)
  }}>
    {lang === 'RU' ? 'Войти' : 'Кіру'}
  </button>
)}
</div>
      </header>

      {showProfile && (
  <section className="form">
    <h2>{lang === 'RU' ? 'Личный кабинет' : 'Жеке кабинет'}</h2>

    <label>{lang === 'RU' ? 'Ваше имя' : 'Атыңыз'}</label>
    <input
      type="text"
      value={fullName}
      onChange={(e) => setFullName(e.target.value)}
      placeholder={lang === 'RU' ? 'Введите ваше имя' : 'Атыңызды енгізіңіз'}
    />

    <label>{lang === 'RU' ? 'Электронная почта' : 'Электрондық пошта'}</label>
    <input
      type="email"
      value={user?.email || ''}
      readOnly
    />

    <button onClick={saveProfileName} disabled={saving}>
      {saving
        ? (lang === 'RU' ? 'Сохранение...' : 'Сақталуда...')
        : (lang === 'RU' ? 'Сохранить имя' : 'Атын сақтау')}
    </button>

    <button onClick={() => setShowProfile(false)}>
      {lang === 'RU' ? 'Закрыть' : 'Жабу'}
    </button>
  </section>
)}
      <main className="main">
        <section className="hero">
          <div className="hero-icon">✧</div>
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>

          <input
            className="search"
            placeholder={t.search}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </section>

        <section className="toolbar">
          <h2>{t.categories}</h2>

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="">{t.all}</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>
                {lang === 'RU' ? c.name_ru : c.name_kk}
              </option>
            ))}
          </select>

          <button onClick={() => setOnlyFavorites(false)}>
            {t.all}
          </button>

          <button onClick={() => {
  if (!user) {
    setRegisterMode(false)
    setShowAuth(true)
    return
  }
  setOnlyFavorites(true)
}}>
  ♥ {t.favorites}
</button>

          <button
  className="add"
  onClick={() => {
    if (!user) {
      setRegisterMode(false)
      setShowAuth(true)
      return
    }
    setShowForm(true)
  }}
>
  {t.add}
</button>
        </section>

        {showForm && (
          <section className="form">
            <h2>{t.add}</h2>

            <input
              placeholder={t.name}
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <input
              placeholder={t.description}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />

            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              <option value="">Выберите категорию</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>
                  {lang === 'RU' ? c.name_ru : c.name_kk}
                </option>
              ))}
            </select>

            <textarea
              placeholder={t.content}
              value={content}
              onChange={e => setContent(e.target.value)}
            />

            <button
              className="add"
              onClick={savePrompt}
              disabled={saving}
            >
              {saving ? t.loading : t.save}
            </button>

            <button onClick={() => setShowForm(false)}>
              {t.cancel}
            </button>
          </section>
        )}

        {error && <p className="empty">{error}</p>}

        <section className="grid">
          {loading ? (
            <p className="empty">{t.loading}</p>
          ) : filtered.length === 0 ? (
            <p className="empty">{t.empty}</p>
          ) : (
            filtered.map(p => {
              const selectedCategory = categories.find(
                c => c.id === p.category_id
              )

              return (
                <article className="prompt-card" key={p.id}>
                  <span className="category">
                    {selectedCategory
                      ? lang === 'RU'
                        ? selectedCategory.name_ru
                        : selectedCategory.name_kk
                      : ''}
                  </span>

                  <button
  className="heart"
  onClick={() => toggleFavorite(p.id)}
>
  {favorites.includes(p.id) ? '♥' : '♡'}
</button>
<h3>
  {lang === 'RU' ? p.title_ru : p.title_kk}
</h3>

<p>
  {lang === 'RU' ? p.description_ru : p.description_kk}
</p>

<button onClick={() => copyPrompt(p.content)}>
  {t.copy}
</button>
    {user && p.author_id === user.id && (
  <>
    <button onClick={() => startEditPrompt(p)}>
      {lang === 'RU' ? 'Редактировать' : 'Өңдеу'}
    </button>

    <button onClick={() => deletePrompt(p)}>
      {lang === 'RU' ? 'Удалить' : 'Жою'}
    </button>
  </>
)}
                </article>
              )
            })
          )}
        </section>

        <footer>✦ PROMPT LIBRARY · 2026</footer>
      </main>
    </div>
  )
}

export default App
