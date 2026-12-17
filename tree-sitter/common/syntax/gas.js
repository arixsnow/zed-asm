// SPDX-License-Identifier: MIT

const { callComma, commaList, labelLine, operatorToken, precedence } = require('../core.js');

const COMMA_SEPARATED_LISTS = ['ARM_APPLE'];
const DARWIN_LOCALS = ['ARM_APPLE'];
const CALL_LISTS = ['AUTO', 'ARM', 'ARM_APPLE'];

function expressionList($, item) {
    return seq(item, repeat(seq(callComma($), item)));
}

function directiveName($, token) {
    return field('name', alias($[token], $.directive_name));
}

function operandItem(ctx, $) {
    const operand = field('operand', $._instruction_operand);
    return CALL_LISTS.includes(ctx.dialect) ? choice(operand, $._call_run) : operand;
}

function operandStep(ctx, $) {
    const item = operandItem(ctx, $);
    return choice(
        seq(callComma($), choice(item, $._missing_operand)),
        ...(CALL_LISTS.includes(ctx.dialect) ? [seq($._call_gap, item)] : []),
    );
}

function instructionOperands(ctx, $) {
    return seq(operandItem(ctx, $), repeat(operandStep(ctx, $)));
}

const RUN_OPERATORS = ['||', '&&', '==', '!=', '<>', '<=', '>=', '<<', '>>'];
const SINGLE_OPERATORS = '-+*/%<>|&^!';
const RUN_PUNCTUATION = '=~:?';
const TEXT_BRACKETS = '{})]';
const REGISTER_PREFIXES = { x86: '%' };
const DIGIT_VALUES = Array.from({ length: 9 }, (_, index) => String.fromCharCode(index + 1)).join(
    '',
);

function characterClass(characters) {
    return new RegExp(`[${characters.replace(/[\\\]\-^[]/g, '\\$&')}]`);
}

function literals(characters, precedence = 0) {
    return choice(
        ...[...characters].map((character) =>
            precedence === 0 ? character : token(prec(precedence, character))
        ),
    );
}

function partition(characters, symbols) {
    return [
        [...characters].filter((character) => symbols.includes(character)).join(''),
        [...characters].filter((character) => !symbols.includes(character)).join(''),
    ];
}

function runValue(side, $, piece, run) {
    return prec[side](choice(piece, alias(run, $.argument)));
}

function appleList($, name, value) {
    const element = field(name, value);
    const step = seq(callComma($), optional(element));
    return choice(seq(element, repeat(step)), seq(step, repeat(step)));
}

function listRules(prefix, name, kinds) {
    const rule = (part) => `_${prefix}_${part}`;
    const following = ($) =>
        kinds.gaps
            ? optional(choice($[rule('items')], $[rule('after_other')]))
            : choice($[rule('items')], $._missing_name);
    return {
        [rule('items')]: ($) =>
            choice(
                seq(field(name, kinds.symbol($)), optional($[rule('after_symbol')])),
                seq(field(name, kinds.other($)), optional($[rule('after_other')])),
                seq(field(name, kinds.glued($)), optional($[rule('after_glued')])),
                ...(kinds.bare
                    ? [seq(field(name, kinds.bare($)), optional(seq(callComma($), following($))))]
                    : []),
            ),
        [rule('after_symbol')]: ($) =>
            choice($[rule('after_other')], seq($._blank, $[rule('items')])),
        [rule('after_other')]: ($) =>
            choice(
                seq(callComma($), following($)),
                ...(kinds.angle
                    ? [seq(field(name, kinds.angle($)), optional($[rule('after_glued')]))]
                    : []),
            ),
        [rule('after_glued')]: ($) => choice($[rule('after_other')], $[rule('items')]),
        ...(kinds.gaps
            ? { [rule('list')]: ($) => choice($[rule('items')], $[rule('after_other')]) }
            : {}),
    };
}

function cppArguments($, marker) {
    const slot = optional(field('argument', $._cpp_value));
    return seq(
        marker,
        '(',
        slot,
        repeat(seq(callComma($), slot)),
        choice(alias($._call_close, ')'), $._unclosed_call),
    );
}

function preprocRest($, ...parts) {
    return [
        repeat(
            choice(
                ...parts,
                alias($.line_comment, $.preproc_comment),
                alias($.block_comment, $.preproc_comment),
            ),
        ),
        optional($._preproc_line_end),
    ];
}

module.exports = (ctx) => {
    const dotLocals = !DARWIN_LOCALS.includes(ctx.dialect);
    const apple = COMMA_SEPARATED_LISTS.includes(ctx.dialect);
    const prefixes = ctx.archs.map((arch) => REGISTER_PREFIXES[arch] ?? '').join('');
    const [symbolOperators, otherOperators] = partition(
        [...SINGLE_OPERATORS].filter((character) => !prefixes.includes(character)).join(''),
        ctx.symbols,
    );
    const [symbolMarks, otherMarks] = partition(
        apple ? RUN_PUNCTUATION.replace('=', '') : RUN_PUNCTUATION,
        ctx.symbols,
    );
    const symbolBracket = ctx.symbols.includes(']');
    const [symbolText, otherText] = partition(TEXT_BRACKETS, ctx.symbols);
    const levels = precedence(ctx);
    return {
        rules: {
            binary_expression: ($) =>
                choice(
                    ...[...levels.operators].map(([operator, level]) =>
                        prec.left(
                            level,
                            seq(
                                field('left', $._expression),
                                field('operator', operatorToken($, operator)),
                                optional($._call_newline),
                                field('right', $._expression),
                            ),
                        )
                    ),
                ),
            unary_expression: ($) =>
                prec(
                    levels.unary,
                    seq(
                        field('operator', choice('-', '+', '~', '!')),
                        field('argument', $._expression),
                    ),
                ),
            parenthesized_expression: ($) => seq('(', $._expression, choice(')', $._unclosed)),

            directive: ($) =>
                choice(
                    directiveName($, '_none_directive'),
                    directiveName($, '_altmacro'),
                    directiveName($, '_noaltmacro'),
                    seq(
                        directiveName($, '_expressions_directive'),
                        optional(expressionList($, field('argument', $._expression))),
                    ),
                    seq(
                        directiveName($, '_optional_expressions_directive'),
                        optional(field('argument', $._expression)),
                        repeat(seq(callComma($), optional(field('argument', $._expression)))),
                    ),
                    seq(
                        directiveName($, '_floats_directive'),
                        ctx.lexical.gnuAs
                            ? seq(
                                optional(field('argument', $._float_value)),
                                repeat(
                                    seq(callComma($), optional(field('argument', $._float_value))),
                                ),
                            )
                            : optional(
                                commaList($, field('argument', $._float_value), callComma($)),
                            ),
                    ),
                    seq(
                        directiveName($, '_float_space_directive'),
                        optional(
                            seq(
                                field('argument', $._value),
                                optional(
                                    seq(callComma($), optional(field('argument', $._float_value))),
                                ),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_name_directive'),
                        choice(field('argument', $._name), $._missing_argument),
                    ),
                    seq(
                        directiveName($, '_names_directive'),
                        choice(field('argument', $._name), $._missing_argument),
                        repeat(seq(callComma($), field('argument', $._name))),
                        optional(callComma($)),
                    ),
                    seq(
                        directiveName($, '_optional_name_directive'),
                        optional(field('argument', $._name)),
                    ),
                    seq(
                        directiveName($, '_name_expressions_directive'),
                        choice(field('argument', $._name), $._missing_argument),
                        optional(
                            seq(callComma($), expressionList($, field('argument', $._expression))),
                        ),
                    ),
                    seq(
                        directiveName($, '_common_directive'),
                        choice(field('argument', $._name), $._missing_argument),
                        optional(callComma($)),
                        expressionList($, field('argument', $._expression)),
                    ),
                    seq(
                        directiveName($, '_strings_directive'),
                        optional(
                            seq(
                                field('argument', $._string_argument),
                                repeat(
                                    choice(
                                        field('argument', $._string_argument),
                                        seq(
                                            callComma($),
                                            choice(
                                                field('argument', $._string_argument),
                                                $._missing_argument,
                                            ),
                                        ),
                                    ),
                                ),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_string_directive'),
                        choice(field('argument', $._string_argument), $._missing_argument),
                    ),
                    seq(
                        directiveName($, '_optional_string_directive'),
                        optional(field('argument', $._string_argument)),
                    ),
                    seq(
                        directiveName($, '_string_expressions_directive'),
                        choice(field('argument', $._string_argument), $._missing_argument),
                        repeat(seq(callComma($), field('argument', $._datum))),
                    ),
                    seq(directiveName($, '_text_directive'), optional(field('argument', $.text))),
                    seq(
                        directiveName($, '_word_directive'),
                        optional(field('argument', choice($._symbol, $.symbol_type))),
                    ),
                    seq(
                        directiveName($, '_words_directive'),
                        repeat(
                            field(
                                'argument',
                                choice($._symbol, $.integer, $.unary_expression, $.string),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_section_directive'),
                        choice(
                            field(
                                'argument',
                                choice(alias($._section_name, $.identifier), $.string),
                            ),
                            $._missing_argument,
                        ),
                        repeat(
                            seq(
                                callComma($),
                                choice(field('argument', $._value), $._missing_argument),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_type_directive'),
                        choice(
                            field('argument', $._expression),
                            seq(
                                field('argument', $._name),
                                optional(callComma($)),
                                choice(
                                    field('argument', $._symbol_type_value),
                                    $._missing_argument,
                                ),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_symver_directive'),
                        choice(field('argument', $._name), $._missing_argument),
                        callComma($),
                        field('argument', alias($._versioned_name, $.identifier)),
                        optional(seq(callComma($), field('argument', $._symbol))),
                    ),
                    seq(
                        directiveName($, '_registers_directive'),
                        optional(
                            seq(
                                field('argument', $._register_argument),
                                repeat(
                                    seq(
                                        callComma($),
                                        choice(
                                            field('argument', $._register_argument),
                                            $._missing_register_argument,
                                        ),
                                    ),
                                ),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_cfi_escape_directive'),
                        optional(
                            expressionList(
                                $,
                                field(
                                    'argument',
                                    choice($._expression, alias($._escape_data, $.macro_call)),
                                ),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_seh_handler_directive'),
                        field('argument', choice($._expression, $.symbol_type)),
                        repeat(
                            seq(
                                callComma($),
                                choice(
                                    field('argument', choice($._expression, $.symbol_type)),
                                    $._missing_argument,
                                ),
                            ),
                        ),
                    ),
                    seq(
                        directiveName($, '_attribute_directive'),
                        field('argument', $._expression),
                        callComma($),
                        field('argument', $._datum),
                    ),
                    seq(
                        directiveName($, '_attribute_subsection_directive'),
                        expressionList($, field('argument', $._datum)),
                    ),
                    seq(
                        directiveName($, '_title_directive'),
                        optional(
                            field('argument', choice($.string, alias($._title_text, $.text))),
                        ),
                    ),
                    seq(
                        directiveName($, '_reloc_directive'),
                        field('argument', $._expression),
                        callComma($),
                        choice(field('argument', $._symbol), $._missing_symbol),
                        optional(seq(callComma($), field('argument', $._expression))),
                    ),
                    seq(
                        directiveName($, '_func_directive'),
                        choice(field('argument', $._name), $._missing_argument),
                        optional(seq(callComma($), field('argument', $._name))),
                    ),
                    seq(
                        directiveName($, '_version_directive'),
                        expressionList($, field('argument', $._expression)),
                        optional(
                            seq(
                                field('argument', $._symbol),
                                expressionList($, field('argument', $._expression)),
                            ),
                        ),
                    ),
                ),
            _name: ($) =>
                choice(
                    $._symbol,
                    alias($.string, $.identifier),
                    $._macro_argument,
                    $.concatenation,
                    $.macro_call,
                ),
            _datum: ($) => choice(prec(1, $.string), $._expression),
            _symbol_type_value: ($) =>
                choice(
                    $.symbol_type,
                    ...(ctx.archs.includes('arm') ? [alias($._hash_type, $.symbol_type)] : []),
                    prec(1, $.string),
                    $._symbol,
                    $.integer,
                ),
            _escape_data: ($) =>
                seq(
                    field('function', $.identifier),
                    field(
                        'arguments',
                        alias(
                            seq('(', field('argument', $._expression), choice(')', $._unclosed)),
                            $.argument_list,
                        ),
                    ),
                ),
            _versioned_name: () => /[^\s,;"'#@]*@{1,3}[^\s,;"'#@]*|[^\s,;"'#@]+/,
            text: ($) => repeat1(choice($._text_item, ',')),
            _compare_text: ($) => repeat1($._text_item),
            _title_text: ($) => seq($._text_start, repeat(choice($._text_item, ','))),
            _text_item: ($) => choice($._text_start, $.string),
            _rest_statement: ($) => directiveName($, '_rest_directive'),
            _end_statement: ($) => directiveName($, '_end_directive'),
            _input_end: ($) =>
                seq(
                    alias($._end_statement, $.directive),
                    optional(seq($._line_end, optional($.ignored_text))),
                ),
            _float_value: ($) =>
                choice(
                    ...(ctx.lexical.gnuAs ? [alias($._prefixed_float, $.float)] : []),
                    $._float_operand,
                    alias($._signed_float, $.unary_expression),
                ),
            _signed_float: ($) =>
                seq(
                    field('operator', choice('-', '+')),
                    ctx.lexical.gnuAs
                        ? optional(field('argument', $._float_operand))
                        : field('argument', $._float_operand),
                ),
            _float_operand: ($) =>
                choice(
                    alias($._float_literal, $.float),
                    $._symbol,
                    $._macro_argument,
                    $.concatenation,
                    $.macro_call,
                ),
            _string_argument: ($) =>
                choice($.string, $._symbol, $._macro_argument, $.concatenation, $.macro_call),

            assignment: ($) =>
                prec(
                    1,
                    seq(
                        field('name', $._defined_name),
                        choice('=', '=='),
                        field('value', $._expression),
                    ),
                ),

            _definition_name: ($) =>
                choice(
                    $.identifier,
                    alias($._dot_identifier, $.identifier),
                    $._macro_argument,
                    $.concatenation,
                ),
            _parameter_head: ($) =>
                seq(
                    field('name', $._definition_name),
                    optional(
                        seq(':', choice(field('qualifier', $.identifier), $._missing_identifier)),
                    ),
                ),
            ...(apple
                ? {
                    _apple_parameter: ($) =>
                        prec.right(
                            seq(
                                $._parameter_head,
                                optional(seq('=', optional(field('default', $._apple_value)))),
                            ),
                        ),
                }
                : {
                    _symbol_parameter: ($) =>
                        choice(
                            $._parameter_head,
                            seq($._parameter_head, '=', field('default', $._symbol_value)),
                        ),
                    _other_parameter: ($) =>
                        seq($._parameter_head, '=', field('default', $._other_value)),
                    _glued_parameter: ($) =>
                        seq(
                            $._parameter_head,
                            '=',
                            field('default', choice($._glued_value, $._angle_value)),
                        ),
                    _bare_parameter: ($) => seq($._parameter_head, '='),
                    ...listRules('parameter', 'parameter', {
                        gaps: false,
                        symbol: ($) => alias($._symbol_parameter, $.parameter),
                        other: ($) => alias($._other_parameter, $.parameter),
                        glued: ($) => alias($._glued_parameter, $.parameter),
                        bare: ($) => alias($._bare_parameter, $.parameter),
                    }),
                }),

            _macro_name_argument: () => ctx.lexical.macroName,
            _macro_mark_argument: () => ctx.lexical.macroMark,

            line_marker: ($) =>
                seq(
                    field('directive', alias($._line_mark, $.preproc_directive)),
                    field('line', $.integer),
                    optional(
                        choice(
                            seq(
                                field('file', $.string),
                                repeat(field('flag', $.integer)),
                                optional(alias($._flags_rest, $.ignored_text)),
                            ),
                            alias($._marker_rest, $.ignored_text),
                        ),
                    ),
                ),
            preproc_line: ($) =>
                choice(
                    seq(
                        field('directive', alias($._preproc_include, $.preproc_directive)),
                        optional(
                            field(
                                'argument',
                                choice(alias($._header_name, $.preproc_argument), $.string),
                            ),
                        ),
                        ...preprocRest($, field('argument', $.preproc_argument)),
                    ),
                    seq(
                        field('directive', alias($._preproc_condition, $.preproc_directive)),
                        ...preprocRest(
                            $,
                            field('condition', alias($.preproc_argument, $.preproc_condition)),
                        ),
                    ),
                    seq(
                        field('directive', $.preproc_directive),
                        ...preprocRest($, field('argument', $.preproc_argument)),
                    ),
                ),
            preproc_define: ($) =>
                seq(
                    field('directive', alias($._preproc_define, $.preproc_directive)),
                    choice(
                        seq(
                            field('name', alias($._preproc_name, $.identifier)),
                            optional(field('parameters', $.preproc_params)),
                            ...preprocRest($, field('value', $.preproc_argument)),
                        ),
                        seq(
                            field('name', alias($._preproc_name, $.identifier)),
                            field(
                                'parameters',
                                alias($._unclosed_preproc_params, $.preproc_params),
                            ),
                            ...preprocRest($),
                        ),
                        seq(...preprocRest($)),
                    ),
                ),
            _preproc_name: () => /[A-Za-z_][A-Za-z0-9_]*/,

            block_comment: () =>
                token(
                    choice(
                        seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
                        ...(ctx.lexical.gnuAs ? [/\/\*([^*]|\*+[^*/])*\**/] : []),
                    ),
                ),

            char: () =>
                token(
                    seq("'", optional(choice(/[^\\\n]/, seq('\\', optional(/./)))), optional("'")),
                ),

            relocation: ($) =>
                prec.left(
                    seq(
                        field(
                            'symbol',
                            choice(
                                $._symbol,
                                alias($.string, $.identifier),
                                alias($._specified_symbol, $.identifier),
                            ),
                        ),
                        alias($._at_attached, '@'),
                        optional(field('specifier', alias($._relocation_specifier, $.identifier))),
                    ),
                ),
            argument_list: ($) => cppArguments($, $._call_arguments),
            _run_operator: () => choice(...RUN_OPERATORS, ...otherOperators),
            ...(symbolOperators ? { _run_symbol_operator: () => literals(symbolOperators) } : {}),
            _run_punctuation: () => literals(otherMarks),
            ...(symbolMarks ? { _run_symbol_punctuation: () => literals(symbolMarks) } : {}),
            ...(symbolText
                ? { _run_symbol_text: () => token(prec(-1, characterClass(symbolText))) }
                : {}),
            _run_text: () => token(prec(-1, characterClass(otherText))),
            _run_mark: () => literals('#@\\', -1),
            _cpp_separator: () => literals(';', -1),
            _run_piece: ($) =>
                choice($._run_symbol_piece, $._run_other_piece, $._run_control_piece),
            _run_symbol_piece: ($) =>
                choice(
                    $._symbol,
                    alias($._symbol_concatenation, $.concatenation),
                    $.location_counter,
                    $._run_value_piece,
                ),
            _run_other_piece: ($) =>
                choice(alias($._other_concatenation, $.concatenation), $._run_mark_piece),
            _cpp_piece: ($) =>
                choice(
                    alias($._cpp_name, $.identifier),
                    alias($._cpp_concatenation, $.concatenation),
                    alias($.location_counter, '.'),
                    '$',
                    $._run_value_piece,
                    $._run_mark_piece,
                    $._run_control_piece,
                ),
            _cpp_name: () => token(prec(1, /[A-Za-z_][A-Za-z0-9_]*/)),
            _run_control_piece: ($) => alias($._control_char, $.char),
            _control_char: () =>
                token(
                    prec(
                        1,
                        seq(
                            "'",
                            choice(
                                characterClass(DIGIT_VALUES),
                                seq('\\', choice('b', 't', characterClass(DIGIT_VALUES))),
                            ),
                            optional("'"),
                        ),
                    ),
                ),
            _symbol_glued_piece: ($) =>
                choice(
                    alias($._glued_argument, $.macro_argument),
                    alias($._glued_text, $.identifier),
                ),
            _other_glued_piece: ($) =>
                choice(
                    alias($._glued_mark, $.macro_argument),
                    alias($._glued_separator, '\\()'),
                    alias($._glued_literal, $.identifier),
                ),
            _symbol_concatenation: ($) =>
                seq(
                    choice($._glue_head, $._symbol_concatenation, $._other_concatenation),
                    $._symbol_glued_piece,
                ),
            _other_concatenation: ($) =>
                seq(
                    choice($._glue_head, $._symbol_concatenation, $._other_concatenation),
                    $._other_glued_piece,
                ),
            _cpp_concatenation: ($) =>
                choice(
                    seq(
                        choice(
                            alias($._cpp_name, $.identifier),
                            $._macro_argument,
                            $._cpp_concatenation,
                        ),
                        choice(alias($._glued_argument, $.macro_argument), $._other_glued_piece),
                    ),
                    seq(
                        choice($._macro_argument, $._cpp_concatenation),
                        alias($._glued_text, $.identifier),
                    ),
                ),
            ...(apple
                ? {
                    _apple_group: ($) =>
                        seq(
                            '(',
                            repeat(choice($._apple_item, ',')),
                            choice(')', $._unclosed_run),
                        ),
                    _apple_item: ($) =>
                        choice(
                            $._run_piece,
                            $.macro_call,
                            $.string,
                            '[',
                            ']',
                            alias($._apple_group, $.argument_list),
                        ),
                    _apple_run: ($) => prec.right(seq($._apple_item, repeat1($._apple_item))),
                    _apple_value: ($) =>
                        choice(
                            alias($._altmacro_string, $.string),
                            alias($._altmacro_value, $.unary_expression),
                            runValue('right', $, $._apple_item, $._apple_run),
                        ),
                    _apple_keyword: ($) =>
                        seq(
                            field('name', $._keyword_name),
                            '=',
                            optional(field('value', $._apple_value)),
                        ),
                    _apple_argument: ($) =>
                        choice($._apple_value, alias($._apple_keyword, $.keyword_argument)),
                }
                : {
                    _paren_group: ($) =>
                        seq('(', repeat($._group_item), choice(')', $._unclosed_group)),
                    _bracket_group: ($) =>
                        seq('[', repeat($._group_item), choice(']', $._unclosed_group)),
                    _group_item: ($) => choice($._symbol_piece, $._other_piece, $.string),
                    _symbol_piece: ($) =>
                        choice(
                            $._run_symbol_piece,
                            $.macro_call,
                            ...(symbolBracket ? [alias($._bracket_group, $.argument_list)] : []),
                        ),
                    _other_piece: ($) =>
                        choice(
                            $._run_other_piece,
                            $._run_control_piece,
                            alias($._paren_group, $.argument_list),
                            ...(symbolBracket ? [] : [alias($._bracket_group, $.argument_list)]),
                        ),
                    _symbol_part: ($) => choice($._symbol_piece, $._symbol_run),
                    _other_part: ($) => choice($._other_piece, $._other_run),
                    _run_part: ($) => choice($._symbol_part, $._other_part),
                    _symbol_run: ($) =>
                        choice(
                            seq($._run_part, choice($._symbol_piece, $.string)),
                            seq($._symbol_part, $._run_control_piece),
                        ),
                    _other_run: ($) =>
                        choice(
                            seq(
                                $._run_part,
                                choice(
                                    $._run_other_piece,
                                    alias($._paren_group, $.argument_list),
                                    ...(symbolBracket
                                        ? []
                                        : [alias($._bracket_group, $.argument_list)]),
                                ),
                            ),
                            seq($._other_part, $._run_control_piece),
                        ),
                    _symbol_value: ($) => choice($._symbol_piece, alias($._symbol_run, $.argument)),
                    _other_value: ($) => choice($._other_piece, alias($._other_run, $.argument)),
                    _glued_value: ($) =>
                        choice($.string, alias($._altmacro_value, $.unary_expression)),
                    _angle_value: ($) => alias($._altmacro_string, $.string),
                    _symbol_keyword: ($) =>
                        seq(field('name', $._keyword_name), '=', field('value', $._symbol_value)),
                    _other_keyword: ($) =>
                        seq(field('name', $._keyword_name), '=', field('value', $._other_value)),
                    _glued_keyword: ($) =>
                        seq(
                            field('name', $._keyword_name),
                            '=',
                            field('value', choice($._glued_value, $._angle_value)),
                        ),
                    ...listRules('call', 'argument', {
                        gaps: true,
                        symbol: ($) =>
                            choice($._symbol_value, alias($._symbol_keyword, $.keyword_argument)),
                        other: ($) =>
                            choice($._other_value, alias($._other_keyword, $.keyword_argument)),
                        glued: ($) =>
                            choice($._glued_value, alias($._glued_keyword, $.keyword_argument)),
                        bare: ($) => alias($._bare_keyword, $.keyword_argument),
                        angle: ($) => $._angle_value,
                    }),
                    ...listRules('value', 'value', {
                        gaps: true,
                        symbol: ($) => $._symbol_value,
                        other: ($) => $._other_value,
                        glued: ($) => $._glued_value,
                        angle: ($) => $._angle_value,
                    }),
                }),
            _cpp_group: ($) =>
                seq(
                    '(',
                    repeat(choice($._cpp_item, ',')),
                    choice(')', $._unclosed_run),
                ),
            _cpp_start: ($) =>
                choice(
                    $._cpp_piece,
                    ...(apple ? ['='] : []),
                    $.string,
                    $._cpp_separator,
                    '[',
                    ']',
                    alias($._cpp_group, $.argument_list),
                ),
            _cpp_item: ($) =>
                choice(
                    $._cpp_start,
                    prec(
                        1,
                        seq(
                            choice(
                                $._run_operator,
                                ...(symbolOperators ? [$._run_symbol_operator] : []),
                                $._cpp_separator,
                            ),
                            $._call_newline,
                        ),
                    ),
                ),
            _cpp_run: ($) => prec.left(seq($._cpp_start, repeat1($._cpp_item))),
            _cpp_value: ($) => runValue('left', $, $._cpp_start, $._cpp_run),
            _call_label: ($) => seq(field('name', alias($._macro_label, $.macro_call)), ':'),
            ...(CALL_LISTS.includes(ctx.dialect)
                ? {
                    _call_run: ($) =>
                        prec(
                            -1,
                            seq(
                                field('operand', $.macro_call),
                                choice(field('operand', $._instruction_operand), $._call_run),
                            ),
                        ),
                }
                : {}),
            _altmacro_value: ($) =>
                seq(
                    field('operator', alias($._altmacro_percent, '%')),
                    field('argument', $._expression),
                ),
            immediate: ($) =>
                seq(field('prefix', $._immediate_prefix), field('value', $._immediate_value)),
            _mnemonic_macro_call: ($) =>
                seq(
                    field('function', alias($._macro_name, $.identifier)),
                    field('arguments', alias($._mnemonic_arguments, $.argument_list)),
                ),
            _mnemonic_arguments: ($) => cppArguments($, $._call_mnemonic),
            _call_instruction: ($) =>
                seq(
                    field('mnemonic', alias($._mnemonic_macro_call, $.macro_call)),
                    optional($._operands),
                ),
            _pp_number: ($) =>
                seq(
                    alias(choice($.integer, $.numeric_label, $.float), 'number'),
                    alias($._glued_text, 'text'),
                ),
            location_counter: () => '.',
            _percent_name: () => token(prec(-1, seq('%', optional(/[A-Za-z0-9_]+/)))),
            ...(dotLocals
                ? { _local_identifier: () => token(prec(1, ctx.lexical.localIdentifier)) }
                : {}),
        },
        choices: {
            _call_name: [($) => $.identifier],
            _macro_arguments: [
                ($) => (apple ? appleList($, 'argument', $._apple_argument) : $._call_list),
            ],
            _statement_arguments: [($) => cppArguments($, $._statement_call)],
            _macro_header: [
                ($) =>
                    seq(
                        alias($._macro_open, '.macro'),
                        choice(field('name', $._definition_name), $._missing_name),
                        optional(','),
                        ...(apple
                            ? [
                                optional(
                                    seq(
                                        field('parameter', alias($._apple_parameter, $.parameter)),
                                        repeat(
                                            choice(
                                                seq(
                                                    ',',
                                                    choice(
                                                        field(
                                                            'parameter',
                                                            alias($._apple_parameter, $.parameter),
                                                        ),
                                                        $._missing_name,
                                                    ),
                                                ),
                                                field(
                                                    'parameter',
                                                    alias($._apple_parameter, $.parameter),
                                                ),
                                            ),
                                        ),
                                    ),
                                ),
                            ]
                            : [optional($._parameter_items)]),
                    ),
            ],
            _macro_end: [($) => alias($._macro_close, '.endm')],
            _conditional_header: [
                ($) => seq(alias($._if_open, '.if'), field('condition', $._expression)),
                ($) =>
                    seq(
                        alias($._if_name_open, '.if'),
                        choice(field('condition', $._name), $._missing_argument),
                    ),
                ($) => seq(alias($._if_text_open, '.if'), optional(field('condition', $.text))),
                ($) =>
                    seq(
                        alias($._if_compare_open, '.if'),
                        optional(field('left', alias($._compare_text, $.text))),
                        optional(seq(callComma($), optional(field('right', $.text)))),
                    ),
                ($) =>
                    seq(
                        alias($._if_strings_open, '.if'),
                        choice(
                            seq(
                                field('left', $.string),
                                optional(
                                    seq(
                                        callComma($),
                                        choice(field('right', $.string), $._missing_argument),
                                    ),
                                ),
                            ),
                            $._missing_argument,
                        ),
                    ),
            ],
            _elseif_header: [
                ($) => seq(alias($._elseif, '.elseif'), field('condition', $._expression)),
            ],
            _else_header: [($) => alias($._else, '.else')],
            _conditional_clauses: [
                ($) => seq(repeat1($.elseif_clause), optional($.else_clause)),
                ($) => $.else_clause,
            ],
            _open_clauses: [($) => repeat1($.elseif_clause)],
            _conditional_end: [($) => alias($._conditional_close, '.endif')],
            _repeat_header: [
                ($) => seq(alias($._rept_open, '.rept'), optional(field('count', $._expression))),
                ($) =>
                    seq(
                        choice(alias($._irp_open, '.irp'), alias($._irpc_open, '.irpc')),
                        choice(field('parameter', $._definition_name), $._missing_name),
                        optional(
                            apple
                                ? seq(callComma($), optional(appleList($, 'value', $._apple_value)))
                                : choice($._value_list, seq($._blank, $._value_items)),
                        ),
                    ),
            ],
            _repeat_end: [($) => alias($._repeat_close, '.endr')],
            _glued_piece: [($) => $._symbol_glued_piece, ($) => $._other_glued_piece],
            _preproc_parameter: [
                ($) => choice(seq(alias($._preproc_name, $.identifier), optional('...')), '...'),
            ],
            _preproc_parameter_list: [
                ($) =>
                    seq(
                        choice($._preproc_parameter, $._missing_parameter),
                        repeat(seq(',', choice($._preproc_parameter, $._missing_parameter))),
                    ),
            ],
            symbol_type: [($) => $._percent_name],
            _line_content: [
                ($) => $.preproc_line,
                ($) => $.preproc_define,
                ($) => $.line_marker,
            ],
            _symbol: [
                ($) => alias($._dot_identifier, $.identifier),
                ($) => alias($._dollar_name, $.identifier),
                ...(dotLocals ? [($) => alias($._local_identifier, $.local_identifier)] : []),
            ],
            _mnemonic: [($) => $._macro_argument, ($) => $.concatenation],
            _local_label: [
                ($) => seq(field('name', alias($._numeric_label_name, $.numeric_label)), ':'),
                ($) => seq(field('name', choice($._macro_argument, $.concatenation)), ':'),
            ],
            _item: [
                ($) => labelLine($, alias($._call_label, $.label), ctx.lexical),
                ($) => alias($._rest_statement, $.directive),
            ],
            _statement: [
                ($) => $.directive,
                ($) => $.assignment,
                ($) => alias($._call_instruction, $.instruction),
            ],
            _defined_name: [
                ($) => $._symbol,
                ($) => alias($.string, $.identifier),
                ($) => $.location_counter,
                ($) => $._macro_argument,
                ($) => $.concatenation,
            ],
            _macro_argument: [
                ($) => alias($._macro_name_argument, $.macro_argument),
                ($) => alias($._macro_mark_argument, $.macro_argument),
            ],
            _glue_head: [($) => $._symbol, ($) => $._macro_argument],
            _keyword_name: [($) => alias($._keyword_word, $.identifier)],
            _keyword_value: [($) => field('value', $._value)],
            _value: [
                ($) => $._expression,
                ($) => prec(1, $.string),
                ($) => $.symbol_type,
                ($) => alias($._section_type_word, $.identifier),
            ],
            _instruction_operand: [($) => $._value],
            _register_argument: [($) => $._value],
            _text_start: apple
                ? [
                    ($) => $._run_piece,
                    () => '[',
                    ($) => alias($._apple_group, $.argument_list),
                ]
                : [($) => $._symbol_piece, ($) => $._other_piece],
            _operands: [($) => instructionOperands(ctx, $)],
            _run_value_piece: [
                ($) => alias($._macro_name_argument, $.macro_argument),
                ($) => $.integer,
                ($) => $.float,
                ($) => $.numeric_label,
                ($) => alias($._pp_number, $.identifier),
                ...(symbolOperators ? [($) => $._run_symbol_operator] : []),
                ...(symbolMarks ? [($) => $._run_symbol_punctuation] : []),
                ...(symbolText ? [($) => $._run_symbol_text] : []),
            ],
            _run_mark_piece: [
                ($) => alias($._macro_mark_argument, $.macro_argument),
                ($) => $.char,
                ($) => $._run_operator,
                ($) => $._run_punctuation,
                ($) => $._run_mark,
                ($) => $._run_text,
            ],
            _expression: [
                ($) => $._symbol,
                ($) => $.integer,
                ($) => $.unary_expression,
                ($) => $.binary_expression,
                ($) => $.parenthesized_expression,
                ($) => $._missing_expression,
                ($) => $.macro_call,
                ($) => alias($._call_concatenation, $.concatenation),
                ($) => alias($.string, $.identifier),
                ($) => $.char,
                ($) => $.relocation,
                ($) => $.location_counter,
                ($) => $.numeric_label,
                ($) => $.float,
                ($) => $._macro_argument,
                ($) => $.concatenation,
            ],
        },
        extras: [($) => $.block_comment, ($) => $._call_reset],
    };
};

module.exports.cppArguments = cppArguments;
module.exports.operandStep = operandStep;
