// Ustawienia stałe
const DEFAULT_START = '08:00'
const DEFAULT_END = '16:00'
const MINUTES_PER_DAY = 1440
const MINIMUM_WORK_DURATION = 5
const TIME_STEP = 30

const BASE_WORK_DAY_MIN = 8 * 60          // 480
const BASE_TAX_MIN = 3 * 60 + 57          // 237
const TAX_RATIO = BASE_TAX_MIN / BASE_WORK_DAY_MIN

function setCookie(name, value, days = 30)
{
  const expires = new Date(Date.now() + days * 864e5).toUTCString()
  document.cookie = `${name}=${value}; expires=${expires}; path=/`
}

function getCookie(name)
{
  return document.cookie.split('; ').reduce((r, v) => {
    const [key, val] = v.split('=')
    return key === name ? val : r
  }, '')
}

function timeToMinutes(timeStr)
{
  const [h, m] = timeStr.split(':').map(Number)
  return h * 60 + m
}

function minutesToTime(mins)
{
  const h = String(Math.floor(mins / 60)).padStart(2, '0')
  const m = String(mins % 60).padStart(2, '0')
  return `${h}:${m}`
}

function getWorkStatePhrase(nowMin, startMin, endMin)
{
  const today = new Date()
  const day = today.getDay() // 0=Sunday, 1=Monday, ..., 6=Saturday

  const isWeekday = day >= 1 && day <= 5

  if (isWeekday && nowMin < startMin)
    return 'będzie on dziś pracował'
  if (isWeekday && nowMin >= startMin && nowMin <= endMin)
    return 'przepracuje on dzisiaj'
  if (isWeekday && nowMin > endMin)
    return 'pracował on dzisiaj'

  return 'pracuje on'
}

function updateIndicator(workStart, workEnd)
{
  const indicator = document.getElementById('indicator')
  const bar = document.querySelector('.bar-container')
  const now = new Date()
  const currentMin = now.getHours() * 60 + now.getMinutes()

  if (currentMin >= workStart && currentMin <= workEnd)
  {
    const percent = (currentMin - workStart) / (workEnd - workStart)
    const barWidth = bar.offsetWidth
    indicator.style.display = 'block'
    indicator.style.left = `${percent * barWidth}px`
  }
  else
    indicator.style.display = 'none'
}

function updateTimeLabels(startTime, endTime)
{
  const midLabel = document.getElementById('midTime')
  const transition = document.querySelector('.transition')
  const taxEl = document.querySelector('.tax-time')
  const freeEl = document.querySelector('.free-time')
  const summary = document.getElementById('workSummary')

  const startMin = timeToMinutes(startTime)
  const endMin = timeToMinutes(endTime)
  const totalWork = endMin - startMin

  const taxMinutes = Math.round(totalWork * TAX_RATIO)
  const freeMinutes = totalWork - taxMinutes

  const taxPercent = (taxMinutes / totalWork) * 100
  const freePercent = 100 - taxPercent

  taxEl.style.width = `${taxPercent}%`
  freeEl.style.width = `${freePercent}%`

  document.getElementById('startTime').value = startTime
  document.getElementById('endTime').value = endTime
  const midTimeStr = minutesToTime(startMin + taxMinutes)
  midLabel.textContent = midTimeStr
  transition.style.left = `${taxPercent}%`

  taxEl.textContent = `${Math.floor(taxMinutes / 60)}h ${taxMinutes % 60}m`
  freeEl.textContent = `${Math.floor(freeMinutes / 60)}h ${freeMinutes % 60}m`

  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const workPhrase = getWorkStatePhrase(nowMin, startMin, endMin)
  const taxPercentStr = (taxPercent).toFixed(1)

  summary.innerHTML =
    `Pracownik etatowy przepracowuje średnio <strong>${taxPercentStr}%</strong> każdego swojego dnia pracy na budżet państwa.<br>` +
    `Oznacza to, że ${workPhrase} na rzecz państwa do godziny <strong>${midTimeStr}</strong>.`
}

function applySettings()
{
  let startTime = document.getElementById('startTime').value
  let endTime = document.getElementById('endTime').value

  if (!startTime || !endTime)
    return

  let startMin = timeToMinutes(startTime)
  let endMin = timeToMinutes(endTime)

  if (endMin <= startMin)
  {
    endMin = startMin + MINIMUM_WORK_DURATION
    endTime = minutesToTime(endMin)
    document.getElementById('endTime').value = endTime
  }

  setCookie('workStart', startTime)
  setCookie('workEnd', endTime)
  updateTimeLabels(startTime, endTime)

  const s = document.getElementById('startTime').value
  const e = document.getElementById('endTime').value
  updateIndicator(timeToMinutes(s), timeToMinutes(e))
}

function adjustTime(targetId, change)
{
  const input = document.getElementById(targetId)
  let current = timeToMinutes(input.value || "00:00")
  current += change
  if (current < 0) current = 0
  if (current > MINUTES_PER_DAY) current = MINUTES_PER_DAY
  input.value = minutesToTime(current)
  applySettings()
}

function initialize()
{
  const startInput = document.getElementById('startTime')
  const endInput = document.getElementById('endTime')

  const savedStart = getCookie('workStart') || DEFAULT_START
  const savedEnd = getCookie('workEnd') || DEFAULT_END

  startInput.value = savedStart
  endInput.value = savedEnd

  startInput.addEventListener('change', applySettings)
  endInput.addEventListener('change', applySettings)

  document.querySelectorAll('.arrows button').forEach(button =>
  {
    const target = button.dataset.target
    const change = button.classList.contains('up') ? TIME_STEP : -TIME_STEP
    button.addEventListener('click', () => adjustTime(target, change))
  })

  applySettings()

  setInterval(() =>
  {
    const s = document.getElementById('startTime').value
    const e = document.getElementById('endTime').value
    if (s && e)
      updateIndicator(timeToMinutes(s), timeToMinutes(e))
  }, 60000)
}

initialize()
