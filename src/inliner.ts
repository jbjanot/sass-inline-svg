import { readFileSync } from 'fs'
import { join } from 'path'
import { CustomFunction, SassMap, SassString, Value } from 'sass'
import { optimize } from 'svgo'
import { changeStyle, encode, EncodingFormat } from './utils.js'

export interface InlinerOptions {
    optimize: boolean
    encodingFormat: EncodingFormat
}

const defaultOptions: InlinerOptions = {
    optimize: false,
    encodingFormat: 'base64'
}

export function inliner(basePath: string, options?: Partial<InlinerOptions>): CustomFunction<'sync'> {
    const config = { ...defaultOptions, ...options }

    return function (args: Value[]): SassString {
        // Support both modern API (args array) and legacy API (individual arguments)
        let path: SassString | any
        let selectors: SassMap | any | undefined

        // Check if this is the modern API (args is an array) or legacy API (args is the first argument directly)
        if (Array.isArray(args)) {
            // Modern API: args is Value[]
            path = args[0] as SassString
            selectors = args[1] as SassMap | undefined
        } else {
            // Legacy API: arguments are passed as individual parameters
            // In this case, 'args' is actually the first argument (path)
            // eslint-disable-next-line prefer-rest-params
            path = arguments[0]
            // eslint-disable-next-line prefer-rest-params
            selectors = arguments[1]
        }

        try {
            // Extract the path string value - support both .text property and .getValue() method
            const pathValue = path.text || (typeof (path as any).getValue === 'function' ? (path as any).getValue() : (path as any).dartValue)
            let content = readFileSync(join(basePath, pathValue))

            if (selectors?.contents?.count())
                content = changeStyle(content, selectors)

            if (config.optimize)
                content = Buffer.from(optimize(content.toString('utf8')).data, 'utf8')

            return encode(content, config.encodingFormat)
        } catch (err) {
            console.error(err)
            throw err
        }
    }
}
