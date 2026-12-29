import { describe, expect, it } from 'vitest';
import {
  inferPlatform,
  isPrivateAddress,
  parseJobImport,
  validateUrlShape,
} from '@/lib/job-import/parse';

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.0.0.1',
    '172.16.4.2',
    '192.168.1.10',
    '169.254.1.1',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::',
    'fe80::1',
    'fd00::1',
    '::ffff:127.0.0.1',
  ])('blocks %s', (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])(
    'allows public %s',
    (address) => {
      expect(isPrivateAddress(address)).toBe(false);
    },
  );
});

describe('validateUrlShape', () => {
  it('accepts a public http(s) URL', () => {
    expect(validateUrlShape('https://example.com/jobs/1').hostname).toBe(
      'example.com',
    );
  });

  it.each([
    'file:///etc/passwd',
    'javascript:alert(1)',
    'ftp://example.com/file',
    'https://user:pass@example.com/job',
    'http://localhost:3000/job',
    'http://127.0.0.1/job',
    'http://10.0.0.5/job',
    'http://example.com:8080/job',
    'http://service.internal/job',
  ])('rejects %s', (url) => {
    expect(() => validateUrlShape(url)).toThrow();
  });
});

describe('inferPlatform', () => {
  it('maps LinkedIn and Indeed', () => {
    expect(inferPlatform('https://www.linkedin.com/jobs/view/1')).toBe(
      'LinkedIn',
    );
    expect(inferPlatform('https://ar.indeed.com/viewjob?jk=1')).toBe('Indeed');
  });

  it('maps known boards to Portal de empleo', () => {
    expect(inferPlatform('https://www.getonboard.com/jobs/1')).toBe(
      'Portal de empleo',
    );
    expect(inferPlatform('https://www.computrabajo.com/job/1')).toBe(
      'Portal de empleo',
    );
  });

  it('falls back to the company website', () => {
    expect(inferPlatform('https://careers.acme.com/jobs/1')).toBe(
      'Web de la Empresa',
    );
  });
});

describe('parseJobImport', () => {
  it('uses JSON-LD JobPosting data when present', () => {
    const html = `
      <html>
        <head>
          <title>Senior Frontend Engineer | Acme</title>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "JobPosting",
              "title": "Senior Frontend Engineer",
              "hiringOrganization": { "@type": "Organization", "name": "Acme" },
              "description": "<p>Build <strong>things</strong> with React.</p>",
              "baseSalary": {
                "@type": "MonetaryAmount",
                "currency": "USD",
                "value": {
                  "@type": "QuantitativeValue",
                  "minValue": 80000,
                  "maxValue": 120000,
                  "unitText": "YEAR"
                }
              }
            }
          </script>
        </head>
      </html>
    `;

    const job = parseJobImport(html, 'https://careers.acme.com/jobs/1');

    expect(job.company).toBe('Acme');
    expect(job.role).toBe('Senior Frontend Engineer');
    expect(job.description).toBe('Build things with React.');
    expect(job.salary).toEqual({
      desired: 80000,
      desiredMax: 120000,
      currency: 'USD',
      frequency: 'year',
    });
    expect(job.platform).toBe('Web de la Empresa');
  });

  it('falls back to OpenGraph and title heuristics', () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Frontend Engineer at Beta" />
          <meta property="og:site_name" content="Beta" />
          <meta name="description" content="A great role." />
          <title>Frontend Engineer at Beta</title>
        </head>
      </html>
    `;

    const job = parseJobImport(html, 'https://jobs.beta.com/1');

    expect(job.company).toBe('Beta');
    expect(job.role).toBe('Frontend Engineer');
    expect(job.description).toBe('A great role.');
  });

  it('splits pipe titles and detects LinkedIn', () => {
    const job = parseJobImport(
      '<title>Backend Engineer | Gamma | LinkedIn</title>',
      'https://www.linkedin.com/jobs/view/123',
    );

    expect(job.platform).toBe('LinkedIn');
    expect(job.role).toBe('Backend Engineer');
    expect(job.company).toBe('Gamma');
  });

  it('extracts the full LinkedIn job description section instead of the meta blurb', () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Sr Frontend Engineer | Coderio | LinkedIn" />
          <meta property="og:description" content="Solicita el puesto de Sr Frontend Engineer en Coderio: Consulta responsabilidades." />
        </head>
        <body>
          <div class="decorated-job-posting__details">
            <section class="core-section-container description">
              <div class="description__text description__text--rich">
                <section class="show-more-less-html">
                  <div class="show-more-less-html__markup relative overflow-hidden">
                    About Us<br><br>We build <strong>tools</strong>.<ul><li>React</li><li>TypeScript</li></ul>
                  </div>
                  <button class="show-more-less-html__button">Show more</button>
                </section>
              </div>
            </section>
          </div>
          <section class="similar-jobs">
            <div class="show-more-less-html__markup">Other job</div>
          </section>
        </body>
      </html>
    `;

    const job = parseJobImport(html, 'https://www.linkedin.com/jobs/view/1');

    expect(job.description).toBe(
      'About Us\nWe build tools.\nReact\nTypeScript',
    );
  });

  it('extracts the description inside the Acerca del empleo heading', () => {
    const html = `
      <html>
        <head>
          <meta property="og:description" content="Resumen corto que aparece antes." />
        </head>
        <body>
          <h2 class="section-title">Acerca del empleo</h2>
          <div class="content">
            <p>Desarrollar APIs.</p>
            <p>Node y Postgres.</p>
          </div>
          <h2 class="section-title">Empleos similares</h2>
          <div>Otro empleo</div>
        </body>
      </html>
    `;

    const job = parseJobImport(html, 'https://www.linkedin.com/jobs/view/2');

    expect(job.description).toBe('Desarrollar APIs.\nNode y Postgres.');
  });

  it('extracts heading description without a container element', () => {
    const html = `<meta property="og:description" content="META"/><h2>About the job</h2><p>Only paragraph</p>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('Only paragraph');
  });

  it('does not use description sections on non-LinkedIn hosts', () => {
    const html = `<meta property="og:description" content="META"/><div class="show-more-less-html__markup">OTHER</div>`;
    expect(
      parseJobImport(html, 'https://careers.acme.com/jobs/1').description,
    ).toBe('META');
  });

  it('missing closing tag falls back to og:description', () => {
    const html = `<meta property="og:description" content="META"/><div class="show-more-less-html__markup">Unclosed`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('META');
  });

  it('caps section description at 10000 chars', () => {
    const html = `<div class="show-more-less-html__markup">${'x'.repeat(12000)}</div>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toHaveLength(10000);
  });

  it('extracts heading description with intro text before the container', () => {
    const html = `<meta property="og:description" content="META"/><h2>About the job</h2>Intro text<div><p>Body</p></div><h2>Similar jobs</h2><div>Other</div>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('Intro text\nBody');
  });

  it('ignores description heading markers on non-LinkedIn hosts', () => {
    const html = `<meta property="og:description" content="META"/><h2>About the job</h2><p>OTHER</p>`;
    expect(
      parseJobImport(html, 'https://careers.acme.com/jobs/1').description,
    ).toBe('META');
  });

  it('does not end a heading section at a nested lower heading', () => {
    const html = `<h2>About the job</h2><p>Intro</p><h3>Requirements</h3><p>Reqs</p><h2>Similar jobs</h2><p>Other</p>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('Intro\nRequirements\nReqs');
  });

  it('handles an unclosed container under the description heading', () => {
    const html = `<meta property="og:description" content="META"/><h2>Acerca del empleo</h2><div><p>Unclosed body</p>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('Unclosed body');
  });

  it('bounds a heading section at the end of the body', () => {
    const html = `<h2>About the job</h2><p>Tail</p></body><p>AFTER BODY</p>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('Tail');
  });

  it('excludes a sibling section after the heading container', () => {
    const html = `<h2>About the job</h2><div><p>Body</p></div><section><p>Sibling</p></section>`;
    expect(
      parseJobImport(html, 'https://www.linkedin.com/jobs/view/1').description,
    ).toBe('Body');
  });

  it('never uses a job board name as the company', () => {
    const html = `
      <meta property="og:title" content="Platform Engineer" />
      <meta property="og:site_name" content="LinkedIn" />
    `;

    const job = parseJobImport(html, 'https://www.linkedin.com/jobs/view/1');

    expect(job.company).toBeUndefined();
    expect(job.role).toBe('Platform Engineer');
  });

  it('leaves unknown fields empty instead of inventing them', () => {
    const job = parseJobImport('<html></html>', 'https://example.com/job');

    expect(job.company).toBeUndefined();
    expect(job.role).toBeUndefined();
    expect(job.description).toBeUndefined();
    expect(job.salary).toBeUndefined();
    expect(job.link).toBe('https://example.com/job');
  });

  it('ignores unsupported salary currencies instead of converting them', () => {
    const html = `
      <script type="application/ld+json">
        {
          "@type": "JobPosting",
          "title": "Engineer",
          "baseSalary": {
            "currency": "CAD",
            "value": { "value": 100000, "unitText": "YEAR" }
          }
        }
      </script>
    `;

    expect(parseJobImport(html, 'https://example.com/job').salary).toBeUndefined();
  });
});
