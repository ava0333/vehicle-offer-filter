# Vehicle Offer Filter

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

Run `python -m unittest -v`. Include a fictional regression case for new
formats. Please keep real exports, credentials and contact details private.

## По-русски

Сохраните объявления в CSV по образцу выше и замените example.csv в команде
на имя своего файла. Для поиска на сегодняшнюю дату уберите параметр
`--as-of` вместе с датой. Результаты с пометкой `review` проверьте вручную.
