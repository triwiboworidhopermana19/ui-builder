import { use } from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent } from 'echarts/components'

export { init } from './echarts-renderer'

use([BarChart, LineChart, GridComponent])
