const DATE = "'^[1-9][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'"
const DATETIME = "'^[1-9][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]+)?(Z|[+-]((0[0-9]|1[0-3]):[0-5][0-9]|14:00))$'"

/** Safe parser for the ISO forms accepted by Date.parse; invalid calendar dates yield NULL. */
export function storyExpiryTimestamp(valueSql: string): string {
  const day = `left(${valueSql},10)`
  const validDay = `to_char(to_date(${day},'YYYY-MM-DD'),'YYYY-MM-DD')=${day}`
  return `CASE WHEN ${valueSql} ~ ${DATETIME} THEN CASE WHEN ${validDay} THEN ${valueSql}::timestamptz END
    WHEN ${valueSql} ~ ${DATE} THEN CASE WHEN ${validDay} THEN ${day}::date::timestamp AT TIME ZONE 'UTC' END END`
}
