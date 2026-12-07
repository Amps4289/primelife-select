import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const PRODUCTS_PATH = path.join(ROOT, 'data', 'products.json');
const POSTS_PATH = path.join(ROOT, 'data', 'posts.json');
const TEMPLATE_PATH = path.join(ROOT, 'posts', 'template.html');

const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const CLAUDE_KEY = process.env.ANTHROPIC_API_KEY || '';
const OPENAI_KEY = process.env.OPENAI_API_KEY || '';

function buildPrompt(product) {
  return `คุณคือผู้เชี่ยวชาญด้านคอนเทนต์ Affiliate ของเพจ "Primelife Select" (เน้นภาษาไทยที่เป็นธรรมชาติ อ่านง่าย น่าเชื่อถือ ไม่ขายตรงจนเกินไป)
ข้อมูลสินค้า:
- รหัสสินค้า: ${product.id}
- ชื่อสินค้า: ${product.name}
- หมวดหมู่: ${product.category}
- ราคาโดยประมาณ: ${product.price} บาท
- จุดเด่น: ${product.highlights}
- ลิงก์ Shopee Affiliate: ${product.affiliateUrl}

กรุณาสร้างคอนเทนต์และตอบกลับเป็น JSON ล้วน (ห้ามมี Markdown code fence) ตามโครงสร้างนี้เท่านั้น:
{
  "title": "หัวข้อบทความรีวิวบนเว็บไซต์ให้น่าคลิก",
  "summary": "สรุปสั้น 1-2 ประโยคสำหรับหน้าแรกและ SEO",
  "pros": ["ข้อดีข้อ 1", "ข้อดีข้อ 2", "ข้อดีข้อ 3"],
  "articleHtml": "<p>เนื้อหาบทความรีวิวแบบ HTML 2-3 ย่อหน้า พร้อมหัวข้อย่อย <h3></p>",
  "social": {
    "facebookPost": "โพสต์ Facebook เพจ Primelife Select (ห้ามวางลิงก์ในโพสต์ ให้ชี้ไปที่คอมเมนต์แรก)",
    "facebookFirstComment": "ข้อความคอมเมนต์แรก พร้อมลิงก์ ${product.affiliateUrl}?sub_id1=fb&sub_id2=${product.id}",
    "instagramCaption": "แคปชัน Instagram สั้นกระชับ พร้อมแฮชแท็ก และบอกให้กดลิงก์หน้าโปรไฟล์ รหัส ${product.id}",
    "tiktokScript": "สคริปต์วิดีโอ 30 วินาที แบ่งช่วง [0-3 วิ Hook], [3-15 วิ ปัญหา+สินค้า], [15-25 วิ จุดเด่น], [25-30 วิ CTA]",
    "googleFlowPrompt": "Video prompt for Omni 1.2 Flash (default model), vertical 9:16 aspect ratio, 360p resolution. Start with '[Model: Omni 1.2 Flash | Aspect Ratio: 9:16 Vertical | Resolution: 360p]' followed by a detailed English cinematic vertical lifestyle video prompt showcasing this product, smooth camera movement"
  }
}`;
}

function extractJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) throw new Error(`Gemini API error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return extractJson(data.candidates[0].content.parts[0].text);
}

async function callClaude(prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!res.ok) throw new Error(`Claude API error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return extractJson(data.content[0].text);
}

async function callOpenAI(prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!res.ok) throw new Error(`OpenAI API error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return extractJson(data.choices[0].message.content);
}

async function generateForProduct(product) {
  const prompt = buildPrompt(product);
  // Use whichever API key is configured (Claude -> Gemini -> OpenAI)
  if (CLAUDE_KEY) {
    console.log(`Generating ${product.id} via Claude...`);
    return await callClaude(prompt);
  }
  if (GEMINI_KEY) {
    console.log(`Generating ${product.id} via Gemini...`);
    return await callGemini(prompt);
  }
  if (OPENAI_KEY) {
    console.log(`Generating ${product.id} via OpenAI...`);
    return await callOpenAI(prompt);
  }
  throw new Error('No API key found. Please set GEMINI_API_KEY, ANTHROPIC_API_KEY, or OPENAI_API_KEY in GitHub Secrets.');
}

async function renderPostHtml(template, post) {
  const sep = post.affiliateUrl.includes('?') ? '&' : '?';
  const trackedUrl = `${post.affiliateUrl}${sep}sub_id1=web&sub_id2=${encodeURIComponent(post.id)}`;
  const prosList = (post.pros || []).map(item => `<li>${item}</li>`).join('');

  const imgUrl = post.imageUrl.startsWith('http') ? post.imageUrl : `../${post.imageUrl}`;

  return template
    .replaceAll('{{TITLE}}', post.title)
    .replaceAll('{{SUMMARY}}', post.summary)
    .replaceAll('{{IMAGE_URL}}', imgUrl)
    .replaceAll('{{CATEGORY}}', post.category)
    .replaceAll('{{ID}}', post.id)
    .replaceAll('{{PUBLISHED_AT}}', post.publishedAt)
    .replaceAll('{{PROS_LIST}}', prosList)
    .replaceAll('{{ARTICLE_HTML}}', post.articleHtml)
    .replaceAll('{{PRICE}}', Number(post.price).toLocaleString('th-TH'))
    .replaceAll('{{AFFILIATE_URL}}', trackedUrl);
}

async function main() {
  const products = JSON.parse(await fs.readFile(PRODUCTS_PATH, 'utf8'));
  const posts = JSON.parse(await fs.readFile(POSTS_PATH, 'utf8'));
  const template = await fs.readFile(TEMPLATE_PATH, 'utf8');

  const pending = products.filter(p => p.status === 'pending');

  if (pending.length > 0) {
    for (const product of pending) {
      const generated = await generateForProduct(product);
      const newPost = {
        id: product.id,
        slug: product.slug,
        title: generated.title,
        summary: generated.summary,
        category: product.category,
        price: product.price,
        imageUrl: product.imageUrl,
        affiliateUrl: product.affiliateUrl,
        publishedAt: new Date().toISOString().slice(0, 10),
        pros: generated.pros,
        articleHtml: generated.articleHtml,
        social: generated.social
      };

      const existingIdx = posts.findIndex(p => p.id === product.id);
      if (existingIdx >= 0) posts[existingIdx] = newPost;
      else posts.unshift(newPost);

      product.status = 'published';
    }

    await fs.writeFile(PRODUCTS_PATH, JSON.stringify(products, null, 2) + '\n', 'utf8');
    await fs.writeFile(POSTS_PATH, JSON.stringify(posts, null, 2) + '\n', 'utf8');
  } else {
    console.log('No pending products found. Syncing HTML pages from posts.json...');
  }

  for (const post of posts) {
    const html = await renderPostHtml(template, post);
    await fs.writeFile(path.join(ROOT, 'posts', `${post.slug}.html`), html, 'utf8');
  }

  console.log(`Done! Total published posts: ${posts.length}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
