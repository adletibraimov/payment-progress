'use client'

import { useEffect, useMemo, useState } from "react";
// @ts-expect-error no types for this lib
import Progress from "react-circle-progress-bar";

type ExchangeRate = { rate: number; date: string };

const money = (value: number, currency: string) => new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency,
  maximumFractionDigits: currency === "EUR" ? 0 : 0,
}).format(value);

export default function InstallmentCircle() {
  const monthlyPayment = 426125;
  const totalMonths = 48;
  const totalAmount = monthlyPayment * totalMonths;
  const apartmentPrice = 29220000;
  const initialPayment = 8766000;

  const [paidMonths, setPaidMonths] = useState(0);
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null);
  const [rateError, setRateError] = useState("");
  const [isLoadingRate, setIsLoadingRate] = useState(false);

  useEffect(() => {
    const now = new Date();
    const start = new Date(2025, 6);
    let monthsPassed = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
    if (now.getDate() >= 10) monthsPassed += 1;
    setPaidMonths(Math.min(totalMonths, Math.max(0, monthsPassed)));
  }, []);

  const refreshRate = async () => {
    setIsLoadingRate(true);
    setRateError("");
    try {
      const response = await fetch("/api/exchange-rate", { cache: "no-store" });
      if (!response.ok) throw new Error("Не удалось получить курс");
      const data: ExchangeRate = await response.json();
      setExchangeRate(data);
    } catch {
      setRateError("Не получилось обновить курс. Попробуйте ещё раз.");
    } finally {
      setIsLoadingRate(false);
    }
  };

  const paidAmount = paidMonths * monthlyPayment;
  const progress = ((paidAmount / totalAmount) * 100).toFixed(1);
  const totalPaid = paidAmount + initialPayment;
  const overallProgress = ((totalPaid / apartmentPrice) * 100).toFixed(1);
  const remainingAmount = totalAmount - paidAmount;
  const apartmentRemaining = Math.max(0, apartmentPrice - totalPaid);
  const apartmentEuro = useMemo(() => exchangeRate ? apartmentPrice / exchangeRate.rate : null, [exchangeRate, apartmentPrice]);

  const startDate = new Date(2025, 6);
  const monthDates = Array.from({ length: totalMonths }, (_, i) => {
    const d = new Date(startDate.getFullYear(), startDate.getMonth() + i);
    return `${d.toLocaleDateString("ru-RU", { month: "short" }).replace(".", "")} ${d.getFullYear()}`;
  });

  return (
    <main className="dashboard">
      <header className="page-header">
        <div>
          <h1>Платёжный план</h1>
          <p className="intro">Квартира в рассрочку · начало в июле 2025</p>
        </div>
        <div className="header-mark" aria-hidden="true">₸</div>
      </header>

      <section className="overview" aria-label="Прогресс оплаты">
        <div className="progress-panel">
          <div className="section-heading">
            <div><p className="eyebrow">РАССРОЧКА</p><h2>План платежей</h2></div>
            <span className="status-pill">{paidMonths} / {totalMonths} месяцев</span>
          </div>
          <div className="progress-content">
            <div className="circle-wrap">
              <Progress progress={progress} strokeWidth={7} ballStrokeWidth={18} reduction={0.25} transitionDuration={0.8}
                background="#e7e7e5" gradient={[{ stop: 0, color: "#45464a" }, { stop: 1, color: "#45464a" }]}
                className="progress-circle" style={{ width: "240px", height: "240px" }} />
            </div>
            <div className="payment-summary">
              <p className="summary-label">Уже выплачено по рассрочке</p>
              <p className="summary-value">{money(paidAmount, "KZT")}</p>
              <div className="summary-track"><span style={{ width: `${progress}%` }} /></div>
              <p className="summary-foot"><strong>{progress}%</strong><span>плановой суммы</span></p>
            </div>
          </div>
          <div className="stat-grid">
            <article className="stat-card text-center"><span>Всего по рассрочке</span><strong>{money(totalAmount, "KZT")}</strong></article>
            <article className="stat-card text-center"><span>Осталось выплатить</span><strong>{money(remainingAmount, "KZT")}</strong></article>
            {/* <article className="stat-card"><span>Ежемесячный платёж</span><strong>{money(monthlyPayment, "KZT")}</strong></article> */}
          </div>
        </div>

        <aside className="apartment-panel">
          <p className="eyebrow">СТОИМОСТЬ КВАРТИРЫ</p>
          <h2>Общая оплата</h2>
          <button className="refresh-button" type="button" onClick={refreshRate} disabled={isLoadingRate}>
            <span className={isLoadingRate ? "refresh-icon spinning" : "refresh-icon"} aria-hidden="true">↻</span>
            {isLoadingRate ? "Обновляем курс…" : exchangeRate ? "Обновить курс" : "Получить курс EUR"}
          </button>
          {exchangeRate && <p className="rate-note">1 € = {exchangeRate.rate.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₸ · данные на {exchangeRate.date}</p>}
          {rateError && <p className="rate-error" role="alert">{rateError}</p>}
          <div className="price-table-wrap">
            <table className="price-table">
              <thead><tr><th>Наименование</th><th>В тенге</th><th>В евро</th></tr></thead>
              <tbody>
                <tr><th scope="row">Квартира</th><td>{money(apartmentPrice, "KZT")}</td><td>{apartmentEuro === null ? "—" : money(apartmentEuro, "EUR")}</td></tr>
                <tr><th scope="row">Первоначальный взнос</th><td>{money(initialPayment, "KZT")}</td><td>{exchangeRate ? money(initialPayment / exchangeRate.rate, "EUR") : "—"}</td></tr>
                <tr><th scope="row">Ежемесячный платёж</th><td>{money(monthlyPayment, "KZT")}</td><td>{exchangeRate ? money(monthlyPayment / exchangeRate.rate, "EUR") : "—"}</td></tr>
                <tr><th scope="row">Оплачено всего</th><td>{money(totalPaid, "KZT")}</td><td>{exchangeRate ? money(totalPaid / exchangeRate.rate, "EUR") : "—"}</td></tr>
                <tr><th scope="row">Осталось оплатить</th><td>{money(apartmentRemaining, "KZT")}</td><td>{exchangeRate ? money(apartmentRemaining / exchangeRate.rate, "EUR") : "—"}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="overall-progress">
            <div className="overall-label"><span>Оплачено за квартиру</span><strong>{overallProgress}%</strong></div>
            <div className="summary-track"><span style={{ width: `${overallProgress}%` }} /></div>
            <p>Первоначальный взнос включён в общий прогресс</p>
          </div>
          {/* <div className="initial-payment"><span>Первоначальный взнос</span><strong>{money(initialPayment, "KZT")}</strong></div> */}
        </aside>
      </section>

      <section className="calendar-panel">
        <div className="section-heading calendar-heading">
          <div><p className="eyebrow">ГРАФИК</p><h2>Календарь платежей</h2></div>
          <div className="legend"><span className="legend-dot paid-dot" />Оплачено<span className="legend-dot future-dot" />Впереди</div>
        </div>
        <div className="payment-years">
          {Array.from({ length: 4 }, (_, yearIndex) => <section className="payment-year" key={yearIndex}>
            <div className="months-grid">
              {monthDates.slice(yearIndex * 12, (yearIndex + 1) * 12).map((date, monthIndex) => {
                const idx = yearIndex * 12 + monthIndex;
                return <div key={date} className={`month-cell ${idx < paidMonths ? "is-paid" : ""}`}>
                  <span className="month-number">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="month-date">{date}</span>
                </div>;
              })}
            </div>
          </section>)}
        </div>
      </section>
    </main>
  );
}
