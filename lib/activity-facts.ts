import type { Activity } from './activities'

// What a parent asks first, read from the words the club wrote. Its own file, so that the browser can use it too.

type Words = Pick<Activity, 'title' | 'text'>

/** All holiday activities are free, unless the club has written a price such as "50 kr". */
export const isFree = ({ title, text }: Words) => !/[1-9][\d\s.,]*(?:kr|kronor|sek|:-)(?!\p{L})/iu.test(`${title}\n${text}`)
