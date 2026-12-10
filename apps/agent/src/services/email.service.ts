import nodemailer from 'nodemailer';
import { PropertyData, formatPrice, SOURCE_LABELS, SOURCE_ICONS, FAVORITE_LABELS } from '@casafinder/shared';

export interface WeeklyReportData {
  recipientEmail: string;
  totalActive: number;
  newProperties: PropertyData[];
  priceDrops: { property: PropertyData; oldPrice: number; newPrice: number }[];
  favorites: { property: PropertyData; level: string; notes?: string | null }[];
  topNearArroyomolinos: PropertyData[];
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    const user = process.env.GMAIL_USER || 'dbenito.rodriguez@gmail.com';
    const pass = process.env.GMAIL_APP_PASSWORD;

    if (pass) {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user,
          pass,
        },
      });
    } else {
      console.warn('[EmailService] GMAIL_APP_PASSWORD no configurado. Los emails se mostrarán por consola.');
    }
  }

  public async sendWeeklyReport(data: WeeklyReportData): Promise<boolean> {
    const subject = `🏡 CasaFinder: Informe Semanal de Chalets y Casas (${data.newProperties.length} nuevas ofertas)`;
    const html = this.buildReportHtml(data);

    if (!this.transporter) {
      console.log(`[EmailService] Simulación de envío a ${data.recipientEmail}`);
      console.log(`Asunto: ${subject}`);
      console.log(`Resumen: ${data.newProperties.length} nuevas, ${data.priceDrops.length} bajadas de precio, ${data.favorites.length} favoritos.`);
      return true;
    }

    try {
      await this.transporter.sendMail({
        from: `"CasaFinder Alertas" <${process.env.GMAIL_USER}>`,
        to: data.recipientEmail,
        subject,
        html,
      });
      console.log(`[EmailService] Informe semanal enviado con éxito a ${data.recipientEmail}`);
      return true;
    } catch (err) {
      console.error(`[EmailService] Error enviando correo:`, err);
      return false;
    }
  }

  private buildReportHtml(data: WeeklyReportData): string {
    const renderPropertyRow = (p: PropertyData, extra?: string) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px; font-weight: 600; color: #1e293b;">
          <a href="${p.sourceUrl}" style="color: #2563eb; text-decoration: none;" target="_blank">
            ${p.title}
          </a>
          ${extra ? `<div style="font-size: 11px; color: #16a34a; font-weight: 500;">${extra}</div>` : ''}
        </td>
        <td style="padding: 10px; color: #475569; font-size: 13px;">${p.town}</td>
        <td style="padding: 10px; font-weight: 700; color: #1d4ed8; font-size: 14px;">${formatPrice(p.price)}</td>
        <td style="padding: 10px; color: #64748b; font-size: 12px;">${p.rooms ? `${p.rooms} hab.` : '-'} | ${p.size ? `${p.size} m²` : '-'}</td>
        <td style="padding: 10px; color: #64748b; font-size: 12px;">${p.distanceToRef != null ? `${p.distanceToRef.toFixed(1)} km` : '-'}</td>
        <td style="padding: 10px; font-size: 12px; color: #334155;">${SOURCE_ICONS[p.source] || ''} ${SOURCE_LABELS[p.source] || p.source}</td>
      </tr>
    `;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
          .container { max-width: 720px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
          .header { background: linear-gradient(135deg, #1e40af, #3b82f6); color: white; padding: 24px; text-align: center; }
          .title { font-size: 24px; font-weight: 800; margin: 0; }
          .subtitle { font-size: 14px; opacity: 0.9; margin-top: 6px; }
          .content { padding: 24px; }
          .section { margin-bottom: 28px; }
          .section-title { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; text-align: left; }
          th { background-color: #f1f5f9; padding: 8px 10px; font-size: 12px; color: #475569; text-transform: uppercase; font-weight: 600; }
          .footer { background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="title">🏠 CasaFinder - Informe Semanal</h1>
            <p class="subtitle">Búsqueda de chalets y casas en Serranillos, Ugena, Carranque y zona Arroyomolinos (≤ 360.000 €)</p>
          </div>

          <div class="content">
            <!-- Resumen Estadístico -->
            <div style="display: flex; gap: 12px; margin-bottom: 24px;">
              <div style="flex: 1; background: #eff6ff; padding: 14px; border-radius: 8px; text-align: center;">
                <div style="font-size: 22px; font-weight: 800; color: #1d4ed8;">${data.newProperties.length}</div>
                <div style="font-size: 12px; color: #3b82f6;">Nuevas esta semana</div>
              </div>
              <div style="flex: 1; background: #f0fdf4; padding: 14px; border-radius: 8px; text-align: center;">
                <div style="font-size: 22px; font-weight: 800; color: #15803d;">${data.priceDrops.length}</div>
                <div style="font-size: 12px; color: #22c55e;">Bajadas de precio</div>
              </div>
              <div style="flex: 1; background: #fefce8; padding: 14px; border-radius: 8px; text-align: center;">
                <div style="font-size: 22px; font-weight: 800; color: #a16207;">${data.favorites.length}</div>
                <div style="font-size: 12px; color: #eab308;">Tus Favoritos</div>
              </div>
            </div>

            <!-- Nuevas Ofertas -->
            ${data.newProperties.length > 0 ? `
              <div class="section">
                <div class="section-title">✨ Nuevas Oportunidades Detectadas</div>
                <table>
                  <thead>
                    <tr>
                      <th>Inmueble</th>
                      <th>Zona</th>
                      <th>Precio</th>
                      <th>Detalles</th>
                      <th>Distancia</th>
                      <th>Fuente</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.newProperties.slice(0, 8).map((p) => renderPropertyRow(p)).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}

            <!-- Bajadas de Precio -->
            ${data.priceDrops.length > 0 ? `
              <div class="section">
                <div class="section-title">📉 Bajadas de Precio Recientes</div>
                <table>
                  <thead>
                    <tr>
                      <th>Inmueble</th>
                      <th>Zona</th>
                      <th>Precio Actual</th>
                      <th>Detalles</th>
                      <th>Distancia</th>
                      <th>Fuente</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.priceDrops.map((d) => renderPropertyRow(d.property, `Antes: ${formatPrice(d.oldPrice)} (-${Math.round((d.oldPrice - d.newPrice)/d.oldPrice*100)}%)`)).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}

            <!-- Más Cercanas a Arroyomolinos -->
            <div class="section">
              <div class="section-title">📍 Más Cercanas a Arroyomolinos (Mejor Precio)</div>
              <table>
                <thead>
                  <tr>
                    <th>Inmueble</th>
                    <th>Zona</th>
                    <th>Precio</th>
                    <th>Detalles</th>
                    <th>Distancia</th>
                    <th>Fuente</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.topNearArroyomolinos.slice(0, 6).map((p) => renderPropertyRow(p)).join('')}
                </tbody>
              </table>
            </div>

            <div style="text-align: center; margin-top: 30px;">
              <a href="https://casafinder.onrender.com" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
                Abrir Portal CasaFinder Completo ↗
              </a>
            </div>
          </div>

          <div class="footer">
            Generado automáticamente por el Agente de Búsqueda CasaFinder para ${data.recipientEmail}.<br>
            Criterio: Chalets y casas ≤ 360.000 € dentro de 25 km de Arroyomolinos.
          </div>
        </div>
      </body>
      </html>
    `;
  }
}
