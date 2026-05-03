import {clipboard} from 'electron'

export default {
  writeText: (text: string) => clipboard.writeText(text),
}
