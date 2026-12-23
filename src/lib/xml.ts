/** By number, as feed readers disagree on `&amp;` and `&lt;` in titles. */
const ENTITIES: Record<string, string> = {
  '&': '&#x26;',
  '<': '&#x3C;',
  '>': '&#x3E;',
  '"': '&#x22;',
};

/** Text inside an XML element or attribute. */
export const escapeXml = (text: string) => text.replace(/[&<>"]/g, (char) => ENTITIES[char]);

export const xmlResponse = (body: string, type = 'application/xml') =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, {
    headers: { 'Content-Type': `${type}; charset=utf-8` },
  });
