import { useState } from 'react'
import { useFetch } from '../hooks/useFetch'
import { COMPETITIONS } from '../api/footballData'
import { ESPN_LEAGUES, espnUrl, fetchNews } from '../api/espn'
import { normalize } from '../utils/normalize'
import { FetchError, LoadingCards } from './FetchStatus'
import ErrorToggle from './ErrorToggle'
import Icon from './Icon'
import PageHero from './PageHero'

const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

// "3 hours ago", "yesterday", "5 days ago"
function timeAgo(isoDate) {
  const minutes = Math.round((new Date(isoDate).getTime() - Date.now()) / 60000)
  if (Math.abs(minutes) < 60) return relativeTime.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relativeTime.format(hours, 'hour')
  return relativeTime.format(Math.round(hours / 24), 'day')
}

// Headlines from ESPN for one competition. Each card links to the full story on ESPN; only the
// headline, ESPN's one-line summary and its photo are shown here.
function NewsPage({ code, onCodeChange, simulateError, onSimulateErrorChange }) {
  const [search, setSearch] = useState('')
  const competition = COMPETITIONS.find((entry) => entry.code === code)

  const url = espnUrl(ESPN_LEAGUES[code], 'news', { limit: 30 }, { broken: simulateError })
  const { data, loading, error, retry } = useFetch(url, fetchNews)

  // Filters the articles already loaded, so typing never sends a request.
  const query = normalize(search.trim())
  const articles = (data?.articles ?? []).filter((article) =>
    normalize(`${article.headline} ${article.description ?? ''}`).includes(query),
  )

  function renderArticles() {
    if (loading) return <LoadingCards label="Loading news…" />
    if (error) return <FetchError title="Couldn't load the news" error={error} onRetry={retry} />
    if (data.articles.length === 0) return <p className="empty-state">No {competition.name} news right now.</p>
    if (articles.length === 0) return <p className="empty-state">No headlines match your search.</p>

    return (
      <ul className="news-grid">
        {articles.map((article) => {
          const image = article.images?.[0]
          return (
            <li key={article.id} className="news-card">
              {image && (
                <img
                  className="news-card__image"
                  src={image.url}
                  alt=""
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                />
              )}
              <div className="news-card__body">
                <h3 className="news-card__headline">
                  {/* The whole card is clickable through this link's ::after, but the link text stays the headline */}
                  <a href={article.links?.web?.href} target="_blank" rel="noopener noreferrer">
                    {article.headline}
                    <span className="visually-hidden"> (opens ESPN in a new tab)</span>
                  </a>
                </h3>
                {article.description && <p className="news-card__summary">{article.description}</p>}
                <p className="news-card__meta">
                  {article.byline && `${article.byline} · `}
                  <time dateTime={article.published}>{timeAgo(article.published)}</time>
                  {article.premium && <span className="news-card__premium">ESPN+</span>}
                  <Icon name="external" size={14} />
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <main className="page">
      <PageHero pageId="news">
        <ul className="league-tabs" aria-label="Competitions">
          {COMPETITIONS.map((entry) => (
            <li key={entry.code}>
              <button
                type="button"
                className="league-tabs__button"
                aria-pressed={entry.code === code}
                onClick={() => onCodeChange(entry.code)}
              >
                <span className="league-tabs__emblem">
                  <img src={entry.emblem} alt="" />
                </span>
                {entry.name}
              </button>
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="page__body">
        <div className="explore-view__intro explore-view__intro--league">
          <div>
            <h2 className="explore-view__title">{competition.name} news</h2>
            <p className="explore-view__subtitle">The latest stories from ESPN</p>
          </div>
          <input
            type="search"
            className="filter-input news__search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter headlines, e.g. Arsenal"
            aria-label="Filter headlines"
          />
        </div>

        {renderArticles()}

        <div className="page__footer">
          <ErrorToggle checked={simulateError} onChange={onSimulateErrorChange} />
        </div>
      </div>
    </main>
  )
}

export default NewsPage
