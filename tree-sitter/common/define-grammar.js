// SPDX-License-Identifier: MIT

const { languages } = require('../../languages.config.cjs');
const { lineJoins } = require('./joins.js');
const { INSTRUCTION_TOKENS } = require('./roles.js');
const lexical = require('./lexical.js');
const symbols = require('./symbols.js');

const MODULES = {
    core: require('./core.js'),
    gas: require('./syntax/gas.js'),
    nasm: require('./syntax/nasm.js'),
    arm: require('./arch/arm.js'),
    x86: require('./arch/x86.js'),
    'x86.gas': require('./arch/x86.gas.js'),
    'x86.nasm': require('./arch/x86.nasm.js'),
};

const STATEMENT_KEYWORDS = [
    '_macro_close',
    '_conditional_close',
    '_repeat_close',
    '_macro_open',
    '_if_open',
    '_if_name_open',
    '_if_text_open',
    '_if_compare_open',
    '_if_strings_open',
    '_rept_open',
    '_irp_open',
    '_irpc_open',
    '_none_directive',
    '_rest_directive',
    '_end_directive',
    '_expressions_directive',
    '_optional_expressions_directive',
    '_floats_directive',
    '_float_space_directive',
    '_name_directive',
    '_names_directive',
    '_optional_name_directive',
    '_name_expressions_directive',
    '_strings_directive',
    '_string_directive',
    '_optional_string_directive',
    '_string_expressions_directive',
    '_text_directive',
    '_word_directive',
    '_words_directive',
    '_type_directive',
    '_symver_directive',
    '_registers_directive',
    '_cfi_escape_directive',
    '_seh_handler_directive',
    '_attribute_directive',
    '_attribute_subsection_directive',
    '_insn_directive',
    '_title_directive',
    '_reloc_directive',
    '_func_directive',
    '_version_directive',
    '_altmacro',
    '_noaltmacro',
    '_linker_hint_directive',
    '_intel_syntax',
    '_att_syntax',
    '_generic_directive',
    '_section_directive',
    '_declaration_directive',
    '_common_directive',
    '_bracket_directive',
    '_data_directive',
    '_align_directive',
    '_use_directive',
    '_times',
    '_equ',
    '_if_macro_open',
    '_if_raw_open',
    'preproc_directive',
    '_preproc_include',
    '_preproc_define',
    '_preproc_set',
    '_preproc_assign',
    '_preproc_macro',
    '_preproc_line',
    '_struc_open',
    '_istruc_open',
    '_struc_close',
    '_istruc_close',
    '_at_word',
];

const CLOSING_TOKENS = [
    '_unclosed_memory',
    '_unclosed',
    '_unclosed_bracket',
    '_unclosed_index',
    '_unclosed_brace',
    '_unclosed_address',
    '_unclosed_arguments',
    '_unclosed_call',
    '_unclosed_run',
    '_unclosed_group',
    '_unclosed_parameters',
    '_unclosed_question',
    '_missing_operand',
    '_missing_label_operand',
    '_missing_argument',
    '_missing_register_argument',
    '_missing_register',
    '_missing_element',
    '_missing_expression',
    '_missing_name',
    '_missing_identifier',
    '_missing_symbol',
    '_missing_parameter',
    '_missing_relocation',
];

const EXTERNALS = [
    'line_comment',
    'comment_line',
    '_comment_newline',
    '_hash',
    '_line_mark',
    '_line_text_mark',
    '_after_label',
    '_dollar',
    '_dollar_name',
    '_at_attached',
    '_type_mark',
    '_separator',
    '_string_content',
    'preproc_argument',
    '_bracket_argument',
    '_raw_word',
    '_section_name',
    'ignored_text',
    '_opcode_extension',
    '_trailing_argument',
    '_line_file',
    '_preproc_line_end',
    '_header_name',
    '_preproc_condition',
    '_preproc_params_open',
    ...CLOSING_TOKENS,
    '_global_label_name',
    '_local_label_name',
    '_numeric_label_name',
    '_dollar_label_name',
    '_dollar_label',
    '_darwin_argument',
    '_glued_argument',
    '_glued_separator',
    '_glued_text',
    '_glued_local',
    '_glued_context',
    '_glued_expansion',
    '_glued_mark',
    '_glued_literal',
    '_blank',
    '_joining_blank',
    '_keyword_word',
    '_prefix_word',
    '_prefix_semicolon',
    '_altmacro_percent',
    '_altmacro_string',
    '_suffix_relocation_name',
    '_relocation_specifier',
    '_relocation_name',
    '_relocation_colon',
    '_register_alias_word',
    '_neon_alias_word',
    '_syntax_prefix',
    '_syntax_noprefix',
    '_register',
    '_arm_register',
    '_system_register',
    '_condition',
    '_shift_word',
    '_extend_word',
    '_predicate_qualifier',
    '_section_type_word',
    '_remainder',
    '_intel_operands',
    '_intel_type_word',
    '_intel_ptr_word',
    '_intel_unary_word',
    '_intel_multiplicative_word',
    '_intel_bitwise_word',
    '_intel_comparison_word',
    '_call_arguments',
    '_macro_label_name',
    '_statement_call',
    '_brace_open',
    '_operand_gap',
    '_preproc_function',
    '_list_open',
    '_index_open',
    '_memory_comma',
    '_bracket_colon',
    '_segment_colon',
    '_range_dash',
    '_writeback_bang',
    '_list_caret',
    '_call_close',
    '_call_newline',
    '_call_reset',
    '_call_mnemonic',
    '_percent_call',
    '_call_gap',
    '_relocation_suffix',
    '_memory_address',
    '_pseudo_prefix',
    'decorator',
    '_decorator_open',
    '_elseif',
    '_elseif_macro',
    '_elseif_raw',
    '_else',
    '_block_end',
    '_end',
    '_strict_word',
    '_address_word',
    '_absolute_word',
    '_wrt_word',
    '_to_word',
    'special_symbol',
    '_alignment_colon',
    '_dup_word',
    '_float_special',
    '_float_operator_word',
    '_memory_open_word',
    '_list_word',
    '_conditional_question',
    '_conditional_colon',
    'uninitialized',
    '_argument_reference',
    'macro_local',
    'context_local',
    'macro_expansion',
    'integer',
    'float',
    'numeric_label',
    '_dot_float',
    '_digit_name',
    '_prefixed_float',
    '_float_literal',
    '_specified_symbol',
    '_hash_type',
    'escape_sequence',
    '_marker_rest',
    '_flags_rest',
    ...STATEMENT_KEYWORDS,
    ...INSTRUCTION_TOKENS,
    '_macro_name',
    '_stray',
    '_error_sentinel',
];

const INLINED = [
    '_line_content',
    '_line_end',
    '_separator_end',
    '_statement',
    '_instruction_operand',
    '_operands',
    '_value',
    '_symbol',
    '_name',
    '_macro_token',
    '_macro_leaf',
    '_call_name',
    '_preproc_parameter_list',
    '_preproc_params_start',
    '_defined_name',
    '_glue_head',
    '_macro_argument',
    '_mnemonic',
    '_instruction_body',
    '_plain_att_operand',
    '_plain_intel_operand',
    '_intel_operand',
    '_register_operand',
    '_register_name',
    '_list_element',
    '_label_operand',
    '_immediate_value',
    '_float_value',
    '_memory_element',
    '_segment_name',
    '_memory_inside',
    '_bracket_inside',
    '_keyword_name',
    '_keyword_value',
    '_macro_end',
    '_else_header',
    '_conditional_clauses',
    '_open_clauses',
    '_conditional_end',
    '_repeat_end',
    '_glued_piece',
];

module.exports = function defineGrammar(grammarName, catalog = languages) {
    const language = catalog.find((candidate) => candidate.grammar === grammarName);
    if (!language) {
        throw new Error(`languages.config.cjs declares no language with grammar "${grammarName}"`);
    }

    const moduleNames = [
        'core',
        language.syntax,
        ...language.archs,
        ...language.archs
            .map((arch) => `${arch}.${language.syntax}`)
            .filter((name) => Object.hasOwn(MODULES, name)),
    ];
    for (const moduleName of moduleNames) {
        if (!Object.hasOwn(MODULES, moduleName)) {
            throw new Error(`unknown module "${moduleName}" for grammar "${grammarName}"`);
        }
    }

    const ctx = {
        syntax: language.syntax,
        archs: language.archs,
        dialect: language.dialect,
        lexical: lexical[language.syntax](language),
        symbols: symbols[language.dialect],
    };
    const rules = {};
    const choices = {};
    const extras = [];
    const conflicts = [];

    for (const moduleName of moduleNames) {
        const fragment = MODULES[moduleName](ctx);
        for (const [name, rule] of Object.entries(fragment.rules ?? {})) {
            if (name in rules) {
                throw new Error(
                    `rule "${name}" is defined twice (again by module "${moduleName}")`,
                );
            }
            rules[name] = rule;
        }
        for (const [name, alternatives] of Object.entries(fragment.choices ?? {})) {
            (choices[name] ??= []).push(...alternatives);
        }
        extras.push(...(fragment.extras ?? []));
        conflicts.push(...(fragment.conflicts ?? []));
    }

    for (const [name, alternatives] of Object.entries(choices)) {
        if (name in rules) {
            throw new Error(`"${name}" is both a rule and a choice point`);
        }
        rules[name] = ($) => choice(...unique(alternatives.map((alternative) => alternative($))));
    }

    const joins = lineJoins(ctx.lexical.spacedJoins);
    for (const [name, rule] of Object.entries(rules)) {
        rules[name] = ($) => joins.joinTolerant(rule($));
    }

    return grammar({
        name: grammarName,
        externals: ($) => EXTERNALS.map((name) => $[name]),
        extras: ($) => [...extras.map((extra) => extra($)), joins.extra],
        conflicts: ($) => unique(conflicts.map((conflict) => conflict($))),
        inline: ($) => INLINED.filter((name) => name in rules).map((name) => $[name]),
        rules,
    });
};

function unique(alternatives) {
    const seen = new Set();
    return alternatives.filter((rule) => {
        const key = rule instanceof RegExp ? `/${rule.source}/${rule.flags}` : JSON.stringify(rule);
        if (seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    });
}

module.exports.STATEMENT_KEYWORDS = STATEMENT_KEYWORDS;
module.exports.CLOSING_TOKENS = CLOSING_TOKENS;
