// SPDX-License-Identifier: MIT

const {
    argumentGroup,
    bracketGroup,
    cppArguments,
    cppRules,
    joinedValues,
    macroArgumentList,
} = require('../syntax/gas.js');
const { intelLevels, x86Decorators } = require('./x86.js');

const PREFIX_SEMICOLONS = ['AUTO'];
const BRACKET_GROUPS = ['X86_GAS'];

function plainList($, first, rest) {
    return seq(
        field('operand', first),
        repeat(seq(',', choice(field('operand', rest), $._missing_operand))),
    );
}

const INTEL_WORD_OPERATORS = [
    ['_intel_multiplicative_word', '*'],
    ['_intel_bitwise_word', '|'],
    ['_intel_comparison_word', '=='],
];

module.exports = (ctx) => {
    if (ctx.syntax !== 'gas') {
        return {};
    }
    const prefixSemicolons = PREFIX_SEMICOLONS.includes(ctx.dialect);
    const { level: decoratorLevel, decorates } = x86Decorators(ctx);
    const intel = intelLevels(ctx);
    const { levels } = intel;
    return {
        conflicts: [($) => [$._intel_parenthesized, $._intel_operand]],
        rules: {
            _register_concatenation: ($) =>
                seq(
                    choice(alias($._register, $.register), alias($._percent_name, $.register)),
                    $._glued_pieces,
                ),
            _register_call: ($) => seq(alias($._percent_call, '%'), $.macro_call),
            _name_typed: ($) =>
                prec.right(
                    seq(
                        field('type', $._symbol),
                        $._operand_gap,
                        field('operand', $._instruction_operand),
                    ),
                ),
            _memory_name: ($) => prec(1, choice($.identifier, $.macro_argument, $.concatenation)),
            _decorated_call_statement: ($) =>
                seq(
                    field('function', alias($._macro_name, $.identifier)),
                    field('arguments', alias($._statement_arguments, $.argument_list)),
                    repeat1(field('decorator', $._decorator_item)),
                ),
            _att_memory: ($) =>
                choice(
                    seq(
                        field('segment', $._x86_register),
                        ':',
                        choice($._att_address, field('displacement', $._expression)),
                    ),
                    $._att_address,
                ),
            _att_address: ($) =>
                prec(
                    1,
                    seq(
                        optional(field('displacement', $._expression)),
                        $._memory_address,
                        '(',
                        choice(
                            seq(
                                field('base', choice($._x86_register, $._memory_name)),
                                $._after_memory_register,
                            ),
                            seq(alias($._memory_comma, ','), $._after_memory_comma),
                        ),
                    ),
                ),
            _after_memory_register: ($) => choice($._memory_close, seq(',', $._after_memory_comma)),
            _after_memory_comma: ($) =>
                choice(
                    $._memory_close,
                    seq(
                        field('index', choice($._x86_register, $._memory_name)),
                        choice(
                            $._memory_close,
                            seq(
                                ',',
                                optional(field('scale', $._expression)),
                                choice(')', $._unclosed),
                            ),
                        ),
                    ),
                    seq(field('scale', $._expression), choice(')', $._unclosed)),
                ),
            _memory_close: ($) => choice(')', $._unclosed_memory),
            indirect: ($) =>
                seq(
                    '*',
                    field(
                        'operand',
                        choice(
                            $._x86_register,
                            alias($._att_memory, $.memory_operand),
                            $._expression,
                        ),
                    ),
                ),
            _syntax_directive: ($) =>
                seq(
                    field('name', alias(choice($._intel_syntax, $._att_syntax), $.directive_name)),
                    optional(
                        field(
                            'argument',
                            alias(choice($._syntax_prefix, $._syntax_noprefix), $.identifier),
                        ),
                    ),
                ),
            decorated_operand: ($) =>
                prec.right(
                    decoratorLevel,
                    seq(
                        field(
                            'operand',
                            choice(
                                $._x86_register,
                                alias($._att_memory, $.memory_operand),
                                $._expression,
                            ),
                        ),
                        repeat1(
                            decorates(
                                choice(
                                    field('decorator', $._decorator_item),
                                    seq($._call_gap, field('decorator', $.macro_call)),
                                ),
                            ),
                        ),
                    ),
                ),
            _intel_macro_call: ($) =>
                seq(
                    field('function', $.identifier),
                    field('arguments', alias($._intel_argument_list, $.argument_list)),
                ),
            _intel_argument_list: ($) => cppArguments($, $._call_arguments, $._intel_cpp_argument),
            _intel_call_concatenation: ($) =>
                seq(alias($._intel_macro_call, $.macro_call), $._glued_pieces),
            _intel_call_item: ($) => choice($._intel_operand, alias($._pp_number, $.identifier)),
            ...cppRules(
                'intel_',
                ($) => $._intel_call_item,
                ($) => alias($._intel_macro_call, $.macro_call),
            ),
            _word_binary: ($) =>
                choice(
                    ...INTEL_WORD_OPERATORS.map(([word, sameAs]) =>
                        prec.left(
                            levels.operators.get(sameAs),
                            seq(
                                field('left', $._expression),
                                field('operator', alias($[word], $.operator_word)),
                                field('right', $._expression),
                            ),
                        )
                    ),
                ),
            _word_unary: ($) =>
                prec(
                    intel.word,
                    seq(
                        field('operator', alias($._intel_unary_word, $.operator_word)),
                        field('argument', $._expression),
                    ),
                ),
            operand_type: ($) => seq($._intel_type_word, optional($._intel_ptr_word)),
            _flags_operands: ($) =>
                choice(
                    seq(
                        field('operand', $.decorator),
                        optional(plainList($, $._flags_att_first, $._instruction_operand)),
                    ),
                    plainList($, $._flags_att_first, $._instruction_operand),
                    seq(
                        $._intel_operands,
                        choice(
                            seq(
                                field('operand', $.decorator),
                                optional(plainList($, $._plain_intel_operand, $._intel_operand)),
                            ),
                            plainList($, $._plain_intel_operand, $._intel_operand),
                        ),
                    ),
                ),
            _flags_att_first: ($) => choice($._value, $._plain_att_operand),
            _intel_call_argument: ($) => choice($._intel_call_value, $.keyword_argument),
            _intel_call_value: ($) =>
                choice($._intel_call_item, alias($._intel_argument_group, $.argument_list)),
            _joined_intel_values: ($) => joinedValues(ctx, $, $._intel_call_value),
            ...(BRACKET_GROUPS.includes(ctx.dialect)
                ? { _bracket_group: ($) => bracketGroup($, $._call_item) }
                : {}),
            _intel_argument_group: ($) => argumentGroup($, $._intel_call_item),
            ...(prefixSemicolons
                ? { _prefix_instruction: ($) => field('prefix', alias($._prefix_word, $.prefix)) }
                : {}),
        },
        choices: {
            ...(BRACKET_GROUPS.includes(ctx.dialect)
                ? { _bracket_value: [($) => alias($._bracket_group, $.argument_list)] }
                : {}),
            _x86_register: [
                ($) => decorates(alias($._percent_name, $.register)),
                ($) => decorates(alias($._register_call, $.register)),
                ($) => decorates(alias($._register_concatenation, $.concatenation)),
            ],
            _intel_operand: [($) => $.decorator],
            _decorator_value: [($) => $.macro_argument, ($) => $.identifier],
            _plain_intel_operand: [($) => $.immediate],
            _macro_arguments: [
                ($) =>
                    seq(
                        $._intel_operands,
                        macroArgumentList(ctx, $, $._intel_call_argument, $._joined_intel_values),
                    ),
            ],
            _statement_arguments: [
                ($) =>
                    seq(
                        $._intel_operands,
                        cppArguments($, $._statement_call, $._intel_cpp_argument),
                    ),
            ],
            _intel_expression: [
                ($) => $.float,
                ($) => $.char,
                ($) => $.numeric_label,
                ($) => $.location_counter,
                ($) => alias($.string, $.identifier),
                ($) => alias($._intel_macro_call, $.macro_call),
                ($) => $.relocation,
                ($) => $.macro_argument,
                ($) => $.concatenation,
                ($) => alias($._intel_call_concatenation, $.concatenation),
            ],
            _intel_binary: INTEL_WORD_OPERATORS.map(([word, sameAs]) => ($) =>
                prec.left(
                    levels.operators.get(sameAs),
                    seq(
                        field('left', $._intel_expression),
                        field('operator', alias($[word], $.operator_word)),
                        field('right', $._intel_expression),
                    ),
                )
            ),
            _intel_unary: [
                ($) =>
                    prec(
                        intel.word,
                        seq(
                            field('operator', alias($._intel_unary_word, $.operator_word)),
                            field('argument', $._intel_expression),
                        ),
                    ),
            ],
            _immediate_prefix: [($) => alias($._dollar, '$')],
            _immediate_value: [($) => $._expression],
            symbol_type: [($) => seq(alias($._type_mark, '@'), choice($.identifier, $.integer))],
            _statement: [
                ($) => alias($._syntax_directive, $.directive),
                ($) => alias($._decorated_call_statement, $.macro_call),
            ],
            _value: [($) => alias($._register, $.register)],
            _expression: [
                ($) => alias($._word_binary, $.binary_expression),
                ($) => alias($._word_unary, $.unary_expression),
            ],
            _instruction_operand: [
                ($) => $._plain_att_operand,
                ($) => $.decorator,
                ($) => prec(1, alias($._percent_name, $.register)),
                ($) => alias($._register_call, $.register),
            ],
            _plain_att_operand: [
                ($) => $.immediate,
                ($) => alias($._register_concatenation, $.concatenation),
                ($) => alias($._att_memory, $.memory_operand),
                ($) => $.indirect,
                ($) => $.decorated_operand,
                ($) => alias($._name_typed, $.typed_operand),
            ],
            _instruction_body: [
                ($) =>
                    seq(
                        field('mnemonic', alias($._flags_instruction, $.mnemonic)),
                        optional($._flags_operands),
                    ),
            ],
            ...(prefixSemicolons
                ? {
                    _item: [
                        ($) =>
                            seq(alias($._prefix_instruction, $.instruction), $._prefix_semicolon),
                    ],
                }
                : {}),
        },
    };
};
