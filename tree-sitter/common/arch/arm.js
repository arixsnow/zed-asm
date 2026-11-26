// SPDX-License-Identifier: MIT

const { ROLES } = require('../roles.js');
const { joinedValues, operandStep } = require('../syntax/gas.js');

const DOLLAR_LABELS = ['AUTO', 'ARM'];
const POSITIONAL_MACRO_ARGUMENTS = ['ARM_APPLE'];
const AARCH32 = ['AUTO', 'ARM'];
const GNU_AS = ['AUTO', 'ARM'];
const APPLE_LOCALS = ['ARM_APPLE'];
const LINKER_HINTS = ['ARM_APPLE'];

const APPLE_LOCAL_PRECEDENCE = 1;

function separated($, step, missing) {
    return seq(',', choice(step, missing));
}

function roleSlot(role, index, $) {
    if (role.labels?.includes(index)) {
        return $._label_operand;
    }
    if (role.conditions?.includes(index)) {
        return $._condition_operand;
    }
    if (role.systems?.includes(index)) {
        return $._system_operand;
    }
    return $._role_operand;
}

function roleLast(role) {
    return Math.max(...(role.labels ?? []), ...(role.conditions ?? []), ...(role.systems ?? []));
}

function roleMissing(role, index, $) {
    if (role.labels?.includes(index) || index === role.optional) {
        return $._missing_label_operand;
    }
    return $._missing_operand;
}

function roleRest(role, index, $) {
    if (index === roleLast(role)) {
        return $._role_trailing;
    }
    return choice($[`_${role.name}_after_${index}`], $._call_tail);
}

function roleStep(role, index, $) {
    if (index === role.optional) {
        return choice(
            prec(
                1,
                seq(field('operand', alias($._arm_register, $.register)), roleRest(role, index, $)),
            ),
            seq(field('operand', $._final_label), optional($._role_trailing)),
            $._slot_call,
        );
    }
    return choice(
        seq(field('operand', roleSlot(role, index, $)), optional(roleRest(role, index, $))),
        $._slot_call,
    );
}

function roleInstruction(role) {
    return ($) =>
        seq(
            field('mnemonic', alias($[`_${role.name}_instruction`], $.mnemonic)),
            optional(roleStep(role, 1, $)),
        );
}

function roleRules(role) {
    const rules = {};
    for (let index = 1; index < roleLast(role); index++) {
        rules[`_${role.name}_after_${index}`] = ($) =>
            separated($, roleStep(role, index + 1, $), roleMissing(role, index + 1, $));
    }
    return rules;
}

function memoryOperand($, open, element) {
    return prec.right(seq(
        open,
        choice(field('operand', element), $._missing_element),
        optional(field('alignment', $.alignment)),
        repeat(seq(',', choice(field('operand', element), $._missing_element))),
        choice(']', $._unclosed_bracket),
        optional(alias($._writeback_bang, '!')),
    ));
}

module.exports = (ctx) => {
    const aarch32 = AARCH32.includes(ctx.dialect);
    const gnu = GNU_AS.includes(ctx.dialect);
    const dollarLabels = DOLLAR_LABELS.includes(ctx.dialect);
    const positionalArguments = POSITIONAL_MACRO_ARGUMENTS.includes(ctx.dialect);
    const appleLocals = APPLE_LOCALS.includes(ctx.dialect);
    const linkerHints = LINKER_HINTS.includes(ctx.dialect);
    const suffixRelocations = gnu && aarch32;

    return {
        rules: {
            predicate: ($) =>
                prec(
                    1,
                    seq(
                        field('register', alias($._arm_register, $.register)),
                        '/',
                        field('qualifier', alias($._predicate_qualifier, $.identifier)),
                    ),
                ),
            shift: ($) =>
                prec.right(
                    1,
                    choice(
                        seq(
                            field('operator', alias($._shift_word, $.shift_operator)),
                            optional(choice($._blank, $._joining_blank)),
                            field('amount', $._shift_amount),
                        ),
                        seq(
                            field('operator', alias($._extend_word, $.shift_operator)),
                            optional(
                                seq(
                                    optional(choice($._blank, $._joining_blank)),
                                    field('amount', $._shift_amount),
                                ),
                            ),
                        ),
                    ),
                ),
            _shift_amount: ($) =>
                choice($.immediate, alias($._arm_register, $.register), $._expression),
            signed_register: ($) =>
                seq(
                    field('sign', choice('-', '+')),
                    field('register', alias($._arm_register, $.register)),
                ),
            _register_name: ($) =>
                choice(
                    alias($._arm_register, $.register),
                    prec(1, $._symbol),
                    prec(1, $.macro_argument),
                    prec(1, $.concatenation),
                    alias($._arm_register_concatenation, $.concatenation),
                    ...(positionalArguments ? [alias($._darwin_argument, $.macro_argument)] : []),
                ),
            _arm_register_concatenation: ($) =>
                prec(1, seq(alias($._arm_register, $.register), $._glued_pieces)),
            writeback: ($) =>
                prec(1, seq(field('register', $._register_name), alias($._writeback_bang, '!'))),
            indexed_register: ($) =>
                prec(
                    1,
                    seq(
                        field('register', $._register_name),
                        alias($._index_open, '['),
                        field('index', $._index),
                        repeat(seq(',', field('index', $._index))),
                        choice(']', $._unclosed_bracket),
                    ),
                ),
            _index: ($) => choice(alias($._arm_register, $.register), $.index_range, $._expression),
            index_range: ($) =>
                seq(
                    field('start', $._expression),
                    alias($._bracket_colon, ':'),
                    field('end', $._expression),
                ),
            memory_operand: ($) => memoryOperand($, '[', $._memory_element),
            _call_memory: ($) =>
                memoryOperand($, seq($._bracketed_argument, '['), $._call_memory_element),
            _call_memory_element: ($) =>
                choice($._memory_element, alias($._joined_memory_elements, $.argument)),
            _joined_memory_elements: ($) => joinedValues(ctx, $, $._memory_element),
            _memory_element: ($) =>
                choice(
                    alias($._arm_register, $.register),
                    $.indexed_register,
                    $.signed_register,
                    $.immediate,
                    $.shift,
                    $.alignment,
                    $._expression,
                ),
            alignment: ($) => seq(alias($._bracket_colon, ':'), field('value', $.integer)),
            register_list: ($) =>
                prec.right(seq(
                    '{',
                    choice($._list_item, $._missing_register),
                    repeat(
                        choice(
                            seq(',', choice($._list_item, $._missing_register)),
                            seq($._call_gap, $._list_item),
                        ),
                    ),
                    choice('}', $._unclosed_brace),
                    optional(
                        seq('[', field('index', $._expression), choice(']', $._unclosed_index)),
                    ),
                    optional(alias($._list_caret, '^')),
                )),
            _list_item: ($) =>
                choice(
                    field('element', $._list_element),
                    seq(field('element', $.macro_call), optional($._list_item)),
                ),
            _list_element: ($) => choice($._register_name, $.indexed_register, $.register_range),
            register_range: ($) =>
                seq(
                    field('start', $._register_name),
                    alias($._range_dash, '-'),
                    choice(field('end', $._register_name), $._missing_register),
                ),
            _register_value_range: ($) =>
                seq(
                    field('start', alias($._arm_register, $.register)),
                    alias($._range_dash, '-'),
                    choice(field('end', alias($._arm_register, $.register)), $._missing_register),
                ),
            register_alias: ($) =>
                seq(
                    field('name', $._defined_name),
                    field(
                        'directive',
                        choice(
                            alias($._register_alias_word, $.directive_name),
                            ...(aarch32 && gnu
                                ? [alias($._neon_alias_word, $.directive_name)]
                                : []),
                        ),
                    ),
                    choice(
                        field('register', choice($._register_name, $.indexed_register)),
                        $._missing_register,
                    ),
                ),
            literal_pool: ($) => seq('=', field('value', $._expression)),
            _label_operand: ($) => choice($._value, $.memory_operand, $.literal_pool),
            _condition_operand: ($) =>
                choice(alias($._condition, $.condition), $._instruction_operand),
            _system_operand: ($) =>
                choice(alias($._system_register, $.register), $._instruction_operand),
            _register_directive: ($) =>
                seq(
                    field(
                        'name',
                        choice(
                            alias($._cfi_register_directive, $.directive_name),
                            ...(gnu ? [alias($._unwind_register_directive, $.directive_name)] : []),
                        ),
                    ),
                    optional(
                        seq(
                            field('argument', $._register_argument),
                            repeat(
                                seq(
                                    ',',
                                    choice(
                                        field('argument', $._register_argument),
                                        $._missing_register_argument,
                                    ),
                                ),
                            ),
                        ),
                    ),
                ),
            _register_argument: ($) =>
                choice(alias($._arm_register, $.register), $.register_list, $._operand),
            ...(linkerHints
                ? {
                    _linker_hint: ($) =>
                        seq(
                            field('name', alias($._linker_hint_directive, $.directive_name)),
                            optional(
                                seq(
                                    field('argument', choice($._symbol, $.integer)),
                                    optional(
                                        seq(
                                            field('argument', $._symbol),
                                            repeat(
                                                seq(
                                                    ',',
                                                    choice(
                                                        field('argument', $._symbol),
                                                        $._missing_symbol,
                                                    ),
                                                ),
                                            ),
                                        ),
                                    ),
                                ),
                            ),
                        ),
                }
                : {}),
            ...(suffixRelocations
                ? {
                    _suffix_relocation: ($) =>
                        prec.left(
                            -1,
                            seq(
                                field('value', $._expression),
                                $._relocation_suffix,
                                '(',
                                choice(
                                    seq(
                                        field(
                                            'specifier',
                                            alias($._suffix_relocation_name, $.identifier),
                                        ),
                                        choice(')', $._unclosed),
                                    ),
                                    seq($._missing_relocation, $._unclosed),
                                ),
                            ),
                        ),
                }
                : {}),
            ...(gnu
                ? {
                    _relocation_operator: ($) =>
                        prec.right(
                            seq(
                                ':',
                                choice(
                                    seq(
                                        field('specifier', alias($._relocation_name, $.identifier)),
                                        choice(
                                            seq(
                                                alias($._relocation_colon, ':'),
                                                field('value', $._expression),
                                            ),
                                            $._missing_relocation,
                                        ),
                                    ),
                                    $._missing_relocation,
                                ),
                            ),
                        ),
                }
                : {}),
            ...(appleLocals
                ? {
                    _apple_local: () =>
                        token(
                            prec(
                                APPLE_LOCAL_PRECEDENCE,
                                new RegExp(`L${ctx.lexical.nameCharacter.source}*`),
                            ),
                        ),
                }
                : {}),
            _role_operand: ($) => $._instruction_operand,
            _final_label: ($) => choice(alias($._arm_register, $.identifier), $._label_operand),
            _register_operand: ($) =>
                choice(
                    alias($._arm_register, $.register),
                    alias($._arm_register_concatenation, $.concatenation),
                    $.indexed_register,
                    $.writeback,
                    $.predicate,
                ),
            _role_trailing: ($) => repeat1(operandStep(ctx, $)),
            _call_tail: ($) => seq($._call_gap, $._operands),
            _slot_call: ($) => prec(-1, seq(field('operand', $.macro_call), $._operands)),
            ...Object.assign({}, ...ROLES.map(roleRules)),
        },
        choices: {
            instruction: ROLES.map(roleInstruction),
            _statement: [
                ($) => $.register_alias,
                ($) => alias($._register_directive, $.directive),
                ...(linkerHints ? [($) => alias($._linker_hint, $.directive)] : []),
            ],
            _immediate_prefix: [
                ($) => alias($._hash, '#'),
                ...(gnu ? [($) => alias($._dollar, '$')] : []),
            ],
            _immediate_value: [($) => $._expression, ($) => alias($._dot_float, $.float)],
            _value: [($) => $.immediate],
            _call_item: [($) => alias($._register_value_range, $.register_range)],
            _bracket_value: [($) => alias($._call_memory, $.memory_operand)],
            ...(positionalArguments
                ? { _glue_head: [($) => alias($._darwin_argument, $.macro_argument)] }
                : {}),
            _instruction_operand: [
                ($) => $._register_operand,
                ($) => $.signed_register,
                ($) => $.memory_operand,
                ($) => $.register_list,
                ($) => $.literal_pool,
                ($) => $.shift,
            ],
            ...(appleLocals
                ? {
                    _symbol: [($) => alias($._apple_local, $.local_identifier)],
                    _call_name: [($) => alias($._apple_local, $.identifier)],
                }
                : {}),
            ...(positionalArguments
                ? { _glue_head: [($) => alias($._darwin_argument, $.macro_argument)] }
                : {}),
            _expression: [
                ...(gnu ? [($) => alias($._relocation_operator, $.relocation)] : []),
                ...(suffixRelocations ? [($) => alias($._suffix_relocation, $.relocation)] : []),
                ...(dollarLabels ? [($) => alias($._dollar_label, $.numeric_label)] : []),
                ...(positionalArguments
                    ? [($) => alias($._darwin_argument, $.macro_argument)]
                    : []),
            ],
            _local_label: dollarLabels
                ? [($) => seq(field('name', alias($._dollar_label_name, $.numeric_label)), ':')]
                : [],
        },
    };
};

module.exports.DOLLAR_LABELS = DOLLAR_LABELS;
