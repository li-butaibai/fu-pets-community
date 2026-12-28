export interface AgeParts {
  years: number
  months: number
}

/**
 * 由生日推导年龄的「岁/月」部分。
 * - 生日非法（格式或日期不存在）或晚于今天时返回 null（视为未知）。
 * - 满整月才进位；不足 1 个月返回 { years: 0, months: 0 }（展示层按「未满月」处理）。
 */
export function agePartsFromBirthday(birthday: string, now: Date = new Date()): AgeParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) return null
  if (day < 1 || day > daysInMonth(year, month)) return null

  const nowYear = now.getFullYear()
  const nowMonth = now.getMonth() + 1
  const nowDay = now.getDate()
  const isFuture =
    year > nowYear ||
    (year === nowYear && month > nowMonth) ||
    (year === nowYear && month === nowMonth && day > nowDay)
  if (isFuture) return null

  let months = (nowYear - year) * 12 + (nowMonth - month)
  if (nowDay < day) months -= 1
  if (months < 0) return null
  return { years: Math.floor(months / 12), months: months % 12 }
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}
