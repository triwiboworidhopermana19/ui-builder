export { init } from 'echarts/core'
import { use } from 'echarts/core'
import { TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'

use([TooltipComponent, SVGRenderer])
