# Vehicle Offer Filter

**[Open the live demo · Открыть демо](https://ava0333.github.io/vehicle-offer-filter/)**

## Browser app

Try 12 fictional offers or paste one listing per line with a shared publication date.
For mixed dates use the CSV template available in the app. No build step, backend,
analytics or third-party assets. Open `index.html` alongside `style.css`, `app.js`
and `filter.js` to run offline. The interface is in Russian.

1. Choose maximum CNY price, horsepower, reference date and calendar window.
2. Use **Подходят** for matches, **Проверить** for unclear data or **Исключены**
   to inspect rejected offers. Search narrows all three groups. Click the star
   to shortlist an offer, then open **Избранное** to see saved rows.
3. **Скачать CSV** exports all rows in the selected view, including those
   beyond the current page. Results include reasons and are not an input template.
   Formula-like fields are prefixed with an apostrophe in downloads.

The app reads UTF-8 semicolon CSV (2 MB, up to 5,000 rows, 4,000 characters
per listing, unique IDs of up to 100 characters). Data and stars are held in
memory until the list is replaced or the page is reloaded. Imported rows
stay on your device. Check the original text before acting on results.

### Быстрый старт

Выберите «Вставить текст» и добавьте по одному объявлению на строку.
Например, `Mazda CX-5 · 155 л.с. · 9.8万元`. Для разных дат скачайте
шаблон и заполните таблицу. Даты в формате ГГГГ-ММ-ДД. Для выгрузки
подходящих машин нажмите «Подходят», затем «Скачать CSV».
Все цены и характеристики демо условные.

## Python CLI

Screen a local CSV of vehicle listings by advertised horsepower, price in
Chinese yuan and publication date. Runs offline with Python 3.10+ and the
standard library. No accounts, scraping or network requests.

## Try it

From the repository directory, run

```sh
python offers.py example.csv --hp 160 --cny 100000 --as-of 2027-01-01
```

The example is fictional. A and B match, C exceeds the power limit and
D needs review because horsepower is missing. Each output line is a JSON
object with the input ID, decision and reason. To save it, append
`> results.jsonl` to the command.

## Bring your own data

Use an authorized UTF-8 export with exactly these semicolon-separated columns.
Quote any field that contains a semicolon. Use unique, non-sensitive IDs.

```csv
id;published;text
001;2026-12-10;Example 155 hp 98,000 CNY
002;2026-12-12;示例车 155马力 9.8万元
003;2026-12-14;Пример 155 л.с. 98 000 юаней
```

Both limits are inclusive. The default window starts two calendar months
before the local date, clamping to month end if necessary. Set `--months`
or supply a fixed end date with `--as-of YYYY-MM-DD`.

## Reading results

- `match` means both extracted numbers fit the limits within the date window.
- `skip` means an out-of-window date or an exceeded limit.
- `review` flags malformed dates, potential ranges or unclear values.
  Checks stop at the first decision, in date, range, power and price order.

This is a screening heuristic. Verify matches against the original listings.
Use units after numbers, a dot for decimals and commas only for thousands.
The tool cannot distinguish deposits from full prices or different horsepower
standards. It does not convert kW, currencies or calculate import costs.
Use the output only if the command exits successfully.

## Contributing

Run `python -m unittest -v` and `node filter.test.js` (Node 18+). Include a fictional regression case for new
formats. Please keep real exports, credentials and contact details private.

## По-русски

Сохраните объявления в CSV по образцу выше и замените example.csv в команде
на имя своего файла. Для поиска на сегодняшнюю дату уберите параметр
`--as-of` вместе с датой. Результаты с пометкой `review` проверьте вручную.
