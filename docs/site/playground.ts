import { mountPlaygrounds } from './mount-playgrounds'
import './playground.css'

mountPlaygrounds(document, new URL('./builder/index.html', document.baseURI))
