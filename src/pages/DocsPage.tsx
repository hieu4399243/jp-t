import { useState } from 'react';
import { Link } from '../components/Link';
import { docImage, docLevels, docs, driveLinks, findDoc, formatSize, levelLabel, type StudyDoc } from '../data/documents';
import { defaultTab } from '../data/level';
import type { Level } from '../data/types';
import { hubRoute } from '../lib/router';
import { NotFound } from './NotFound';

/** Google Drive không quét vi-rút được file lớn nên hỏi lại trước khi tải. */
const DRIVE_SCAN_LIMIT = 25e6;

/** `?tai-lieu`: danh sách tài liệu; `?tai-lieu=<slug>`: xem thử một tài liệu. */
export function DocsPage({ level, slug }: { level?: Level; slug?: string }) {
  if (!slug) return <DocList level={level} />;
  const doc = findDoc(slug);
  return doc ? <DocDetail key={doc.slug} doc={doc} level={level} /> : <NotFound what="tài liệu" />;
}

function Crumbs({ level, doc }: { level?: Level; doc?: StudyDoc }) {
  return (
    <nav className="breadcrumb" aria-label="Vị trí">
      <Link to={{ page: 'home' }}>Trang chủ</Link>
      <span aria-hidden="true">›</span>
      {level && (
        <>
          <Link to={hubRoute(level.id, defaultTab(level))}>{level.label}</Link>
          <span aria-hidden="true">›</span>
        </>
      )}
      {doc ? (
        <>
          <Link to={{ page: 'docs', level: level?.id }}>Tài liệu</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{doc.title}</span>
        </>
      ) : (
        <span aria-current="page">Tài liệu</span>
      )}
    </nav>
  );
}

/** Một trang PDF đã cắt thành ảnh: AVIF cho trình duyệt mới, JPEG cho trình duyệt cũ. */
function PageImage({ doc, name, width, alt, eager }: { doc: StudyDoc; name: 'bia' | number; width: number; alt: string; eager?: boolean }) {
  return (
    <picture>
      <source srcSet={docImage(doc, name, 'avif')} type="image/avif" />
      <img
        src={docImage(doc, name, 'jpg')}
        alt={alt}
        width={width}
        height={Math.round(width * doc.ratio)}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    </picture>
  );
}

function LevelTags({ doc }: { doc: StudyDoc }) {
  return (
    <span className="doc-tags">
      {doc.levels.map((id) => (
        <span key={id} className="tag">
          {levelLabel(id)}
        </span>
      ))}
    </span>
  );
}

function DocList({ level }: { level?: Level }) {
  const levelIds = docLevels();
  const [filter, setFilter] = useState<string | null>(null);
  const shown = filter ? docs.filter((d) => d.levels.includes(filter)) : docs;

  return (
    <>
      <Crumbs level={level} />
      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          📚
        </span>
        <div className="page-head-text">
          <h1>
            Tài liệu <span className="jp muted">資料</span>
          </h1>
          <p className="muted">
            File PDF miễn phí do thầy cô, bạn học chia sẻ. Bấm vào từng tài liệu để <strong>xem thử vài trang</strong> ngay trên web, ưng rồi
            mới tải về.
          </p>
          <div className="page-head-stats">
            <span className="tag">{docs.length} tài liệu</span>
          </div>
        </div>
      </header>

      {docs.length > 1 && levelIds.length > 1 && (
        <div className="chips group-filter" role="group" aria-label="Lọc theo cấp">
          <button type="button" className={`chip ${filter === null ? 'active' : ''}`} aria-pressed={filter === null} onClick={() => setFilter(null)}>
            Tất cả
          </button>
          {levelIds.map((id) => (
            <button key={id} type="button" className={`chip ${filter === id ? 'active' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {levelLabel(id)}
            </button>
          ))}
        </div>
      )}

      <ul className="doc-grid">
        {shown.map((doc, i) => (
          <li key={doc.slug}>
            <Link to={{ page: 'docs', slug: doc.slug, level: level?.id }} className="doc-card">
              <span className="doc-cover">
                <PageImage doc={doc} name="bia" width={480} alt="" eager={i < 4} />
              </span>
              <span className="doc-card-body">
                <LevelTags doc={doc} />
                <strong className="doc-card-title">{doc.title}</strong>
                <span className="doc-meta">
                  {doc.pages} trang · {formatSize(doc.bytes)}
                </span>
                <span className="doc-meta">{doc.author}</span>
                <span className="doc-card-cta">Xem thử {doc.preview.length} trang →</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function Downloads({ doc }: { doc: StudyDoc }) {
  const links = driveLinks(doc);
  return (
    <>
      <div className="doc-actions">
        <a className="btn btn-primary btn-3d" href={links.download} target="_blank" rel="noopener noreferrer">
          ⬇ Tải PDF ({formatSize(doc.bytes)})
        </a>
        <a className="btn" href={links.view} target="_blank" rel="noopener noreferrer">
          Mở trên Google Drive ↗
        </a>
      </div>
      {doc.bytes > DRIVE_SCAN_LIMIT && (
        <p className="doc-note">
          File lớn nên Google Drive có thể báo không quét được vi-rút: bấm <strong>Vẫn tải xuống</strong> (Download anyway) để tải.
        </p>
      )}
    </>
  );
}

function DocDetail({ doc, level }: { doc: StudyDoc; level?: Level }) {
  const rest = doc.pages - doc.preview.length - (doc.preview.some((p) => p.page === 1) ? 0 : 1);
  return (
    <>
      <Crumbs level={level} doc={doc} />
      <header className="doc-head">
        <div className="doc-head-cover">
          <PageImage doc={doc} name="bia" width={480} alt={`Bìa tài liệu ${doc.title}`} eager />
        </div>
        <div className="doc-head-text">
          <LevelTags doc={doc} />
          <h1>{doc.title}</h1>
          <p className="muted">Tác giả: {doc.author}</p>
          <ul className="doc-facts">
            <li>
              <strong>{doc.pages}</strong> trang
            </li>
            <li>PDF · {formatSize(doc.bytes)}</li>
          </ul>
          <p>{doc.description}</p>
          {doc.contents.length > 0 && (
            <>
              <h2 className="doc-sub">Bên trong có gì</h2>
              <ul className="doc-contents">
                {doc.contents.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </>
          )}
          <Downloads doc={doc} />
        </div>
      </header>

      <section className="doc-preview" aria-labelledby="xem-thu">
        <h2 id="xem-thu">
          Xem thử {doc.preview.length} trang <span className="muted">/ {doc.pages} trang</span>
        </h2>
        <ol className="doc-pages">
          {doc.preview.map((p) => (
            <li key={p.page}>
              <figure className="doc-page">
                <PageImage doc={doc} name={p.page} width={1000} alt={`Trang ${p.page} của tài liệu ${doc.title}`} />
                <figcaption>
                  Trang {p.page}/{doc.pages}
                  {p.caption && ` · ${p.caption}`}
                </figcaption>
              </figure>
            </li>
          ))}
        </ol>
        <div className="card doc-end">
          <p>
            {rest > 0 ? (
              <>
                Còn <strong>{rest} trang</strong> nữa trong file. Ưng thì tải về để học trọn bộ nhé.
              </>
            ) : (
              'Ưng thì tải về để học nhé.'
            )}
          </p>
          <Downloads doc={doc} />
        </div>
      </section>
    </>
  );
}
