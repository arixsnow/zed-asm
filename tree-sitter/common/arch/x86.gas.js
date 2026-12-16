// SPDX-License-Identifier: MIT

const { callComma } = require('../core.js');
const { cppArguments } = require('../syntax/gas.js');
const { intelLevels, x86Decorators } = require('./x86.js');

const PREFIX_SEMICOLONS = ['AUTO'];

function plainList($, first, rest) {
    return seq(
        field('operand', first),
        repeat(seq(callComma($), choice(field('operand', rest), $._missing_operand))),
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
            _memory_name: ($) => prec(1, choice($.identifier, $._macro_argument, $.concatenation)),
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
                            seq(callComma($, alias($._memory_comma, ',')), $._after_memory_comma),
                        ),
                    ),
                ),
            _after_memory_register: ($) =>
                choice($._memory_close, seq(callComma($), $._after_memory_comma)),
            _after_memory_comma: ($) =>
                choice(
                    $._memory_close,
                    seq(
                        field('index', choice($._x86_register, $._memory_name)),
                        choice(
                            $._memory_close,
                            seq(
                                callComma($),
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
            _insn_statement: ($) =>
                seq(
                    field('name', alias($._insn_directive, $.directive_name)),
                    optional(field('argument', alias($._insn_encoding, $.identifier))),
                    field('argument', $._expression),
                    optional(field('argument', alias($._opcode_extension, $.identifier))),
                    optional(seq(callComma($), $._operands)),
                ),
            _insn_encoding: () => token(prec(1, /(?:VEX|EVEX|XOP[0-9]+)(?:\.[0-9A-Za-z_]+)*/)),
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
            _intel_argument_list: ($) => cppArguments($, $._call_arguments),
            _intel_call_concatenation: ($) =>
                seq(alias($._intel_macro_call, $.macro_call), $._glued_pieces),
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
            ...(prefixSemicolons
                ? { _prefix_instruction: ($) => field('prefix', alias($._prefix_word, $.prefix)) }
                : {}),
        },
        choices: {
            _run_symbol_piece: [
                ($) => alias($._percent_name, $.register),
                ($) => alias($._register, $.register),
            ],
            _run_other_piece: [($) => $.decorator],
            _x86_register: [
                ($) => decorates(alias($._percent_name, $.register)),
                ($) => decorates(alias($._register_call, $.register)),
                ($) => decorates(alias($._register_concatenation, $.concatenation)),
            ],
            _intel_operand: [($) => $.decorator],
            _decorator_value: [($) => $._macro_argument, ($) => $.identifier],
            _plain_intel_operand: [($) => $.immediate],
            _intel_expression: [
                ($) => $.float,
                ($) => $.char,
                ($) => $.numeric_label,
                ($) => $.location_counter,
                ($) => alias($.string, $.identifier),
                ($) => alias($._intel_macro_call, $.macro_call),
                ($) => $.relocation,
                ($) => $._macro_argument,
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
                ($) => alias($._insn_statement, $.directive),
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
