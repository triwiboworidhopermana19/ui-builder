import { provideCommerceRenderers } from '@ui-builder/commerce-ui/host'
import Button from '../../../components/blocks/ButtonBlock.vue'
import Image from '../../../components/blocks/ImageBlock.vue'
import Layers from '../canvas/BuilderCanvasList.vue'
import Viewport from '../canvas/BuilderViewport.vue'

export function provideCommercePreview() {
  provideCommerceRenderers({ Button, Image, Layers, Viewport })
}
