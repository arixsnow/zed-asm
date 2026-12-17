// SPDX-License-Identifier: MIT

#ifndef TREE_SITTER_ASM_SCANNER_H
#define TREE_SITTER_ASM_SCANNER_H

#if !defined(__STDC_VERSION__) || __STDC_VERSION__ < 201112L
#error "scanner.h requires C11 or later"
#endif /* __STDC_VERSION__ */

#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#ifndef ASM_GRAMMAR_NAME
#error "define ASM_GRAMMAR_NAME before including scanner.h"
#endif /* ASM_GRAMMAR_NAME */

enum SemicolonMode {
    SEMICOLON_SEPARATES,
    SEMICOLON_COMMENTS,
    SEMICOLON_HEURISTIC,
};

#if (defined(ASM_DIALECT_AUTO) + defined(ASM_DIALECT_ARM) + defined(ASM_DIALECT_ARM_APPLE) \
    + defined(ASM_DIALECT_X86_GAS) + defined(ASM_DIALECT_X86_NASM))                        \
    != 1
#error "define exactly one ASM_DIALECT_* macro before including scanner.h"
#endif /* exactly one ASM_DIALECT_* */

#ifdef ASM_DIALECT_AUTO
#define ASM_ARM_OPERANDS           1
#define ASM_X86_OPERANDS           1
#define ASM_BANG_OPERATOR          1
#define ASM_RELOCATION_OPERATORS   1
#define ASM_SUFFIX_RELOCATIONS     1
#define ASM_GNU_SYNTAX             1
#define ASM_HASH_IMMEDIATES        1
#define ASM_HASH_NEEDS_VALUE       1
#define ASM_HASH_COMMENTS          1
#define ASM_AT_COMMENTS            1
#define ASM_SLASH_COMMENTS         1
#define ASM_DOLLAR_IMMEDIATES      1
#define ASM_DARWIN_LOCALS          0
#define ASM_DARWIN_ARGUMENTS       0
#define ASM_QUESTION_NAMES         1
#define ASM_AT_NAMES               0
#define ASM_COLON_TYPE_MARK        0
#define ASM_RESERVED_NAMES         0
#define ASM_NAMED_STATEMENTS       0
#define ASM_INTEL_ONLY             0
#define ASM_FOLDED_DECORATORS      0
#define ASM_BACKQUOTE_STRINGS      0
#define ASM_PERCENT_MACROS         0
#define ASM_WORD_JOINS             0
#define ASM_COMMENT_JOINS          0
#define ASM_SPACED_JOINS           1
#define ASM_SEMICOLONS             SEMICOLON_HEURISTIC
#define ASM_PERCENT_SEPARATOR      1
#define ASM_AARCH64_GNU_KEYWORDS   1
#define ASM_AARCH64_APPLE_KEYWORDS 1
#define ASM_AARCH32_KEYWORDS       1
#define ASM_X86_GAS_KEYWORDS       1
#define ASM_X86_NASM_KEYWORDS      0
#elif defined(ASM_DIALECT_ARM)
#define ASM_ARM_OPERANDS           1
#define ASM_X86_OPERANDS           0
#define ASM_BANG_OPERATOR          1
#define ASM_RELOCATION_OPERATORS   1
#define ASM_SUFFIX_RELOCATIONS     1
#define ASM_GNU_SYNTAX             1
#define ASM_HASH_IMMEDIATES        1
#define ASM_HASH_NEEDS_VALUE       0
#define ASM_HASH_COMMENTS          0
#define ASM_AT_COMMENTS            1
#define ASM_SLASH_COMMENTS         0
#define ASM_DOLLAR_IMMEDIATES      1
#define ASM_DARWIN_LOCALS          0
#define ASM_DARWIN_ARGUMENTS       0
#define ASM_QUESTION_NAMES         0
#define ASM_AT_NAMES               0
#define ASM_COLON_TYPE_MARK        0
#define ASM_RESERVED_NAMES         0
#define ASM_NAMED_STATEMENTS       0
#define ASM_INTEL_ONLY             0
#define ASM_FOLDED_DECORATORS      0
#define ASM_BACKQUOTE_STRINGS      0
#define ASM_PERCENT_MACROS         0
#define ASM_WORD_JOINS             0
#define ASM_COMMENT_JOINS          0
#define ASM_SPACED_JOINS           1
#define ASM_SEMICOLONS             SEMICOLON_SEPARATES
#define ASM_PERCENT_SEPARATOR      0
#define ASM_AARCH64_GNU_KEYWORDS   1
#define ASM_AARCH64_APPLE_KEYWORDS 0
#define ASM_AARCH32_KEYWORDS       1
#define ASM_X86_GAS_KEYWORDS       0
#define ASM_X86_NASM_KEYWORDS      0
#elif defined(ASM_DIALECT_ARM_APPLE)
#define ASM_ARM_OPERANDS           1
#define ASM_X86_OPERANDS           0
#define ASM_BANG_OPERATOR          0
#define ASM_RELOCATION_OPERATORS   0
#define ASM_SUFFIX_RELOCATIONS     0
#define ASM_GNU_SYNTAX             1
#define ASM_HASH_IMMEDIATES        1
#define ASM_HASH_NEEDS_VALUE       0
#define ASM_HASH_COMMENTS          0
#define ASM_AT_COMMENTS            0
#define ASM_SLASH_COMMENTS         0
#define ASM_DOLLAR_IMMEDIATES      0
#define ASM_DARWIN_LOCALS          1
#define ASM_DARWIN_ARGUMENTS       1
#define ASM_QUESTION_NAMES         0
#define ASM_AT_NAMES               0
#define ASM_COLON_TYPE_MARK        0
#define ASM_RESERVED_NAMES         0
#define ASM_NAMED_STATEMENTS       0
#define ASM_INTEL_ONLY             0
#define ASM_FOLDED_DECORATORS      0
#define ASM_BACKQUOTE_STRINGS      0
#define ASM_PERCENT_MACROS         0
#define ASM_WORD_JOINS             0
#define ASM_COMMENT_JOINS          0
#define ASM_SPACED_JOINS           1
#define ASM_SEMICOLONS             SEMICOLON_COMMENTS
#define ASM_PERCENT_SEPARATOR      1
#define ASM_AARCH64_GNU_KEYWORDS   0
#define ASM_AARCH64_APPLE_KEYWORDS 1
#define ASM_AARCH32_KEYWORDS       0
#define ASM_X86_GAS_KEYWORDS       0
#define ASM_X86_NASM_KEYWORDS      0
#elif defined(ASM_DIALECT_X86_GAS)
#define ASM_ARM_OPERANDS           0
#define ASM_X86_OPERANDS           1
#define ASM_BANG_OPERATOR          1
#define ASM_RELOCATION_OPERATORS   0
#define ASM_SUFFIX_RELOCATIONS     0
#define ASM_GNU_SYNTAX             1
#define ASM_HASH_IMMEDIATES        0
#define ASM_HASH_NEEDS_VALUE       0
#define ASM_HASH_COMMENTS          1
#define ASM_AT_COMMENTS            0
#define ASM_SLASH_COMMENTS         1
#define ASM_DOLLAR_IMMEDIATES      1
#define ASM_DARWIN_LOCALS          0
#define ASM_DARWIN_ARGUMENTS       0
#define ASM_QUESTION_NAMES         1
#define ASM_AT_NAMES               1
#define ASM_COLON_TYPE_MARK        0
#define ASM_RESERVED_NAMES         0
#define ASM_NAMED_STATEMENTS       0
#define ASM_INTEL_ONLY             0
#define ASM_FOLDED_DECORATORS      0
#define ASM_BACKQUOTE_STRINGS      0
#define ASM_PERCENT_MACROS         0
#define ASM_WORD_JOINS             0
#define ASM_COMMENT_JOINS          0
#define ASM_SPACED_JOINS           1
#define ASM_SEMICOLONS             SEMICOLON_SEPARATES
#define ASM_PERCENT_SEPARATOR      0
#define ASM_AARCH64_GNU_KEYWORDS   0
#define ASM_AARCH64_APPLE_KEYWORDS 0
#define ASM_AARCH32_KEYWORDS       0
#define ASM_X86_GAS_KEYWORDS       1
#define ASM_X86_NASM_KEYWORDS      0
#elif defined(ASM_DIALECT_X86_NASM)
#define ASM_ARM_OPERANDS           0
#define ASM_X86_OPERANDS           1
#define ASM_BANG_OPERATOR          0
#define ASM_RELOCATION_OPERATORS   0
#define ASM_SUFFIX_RELOCATIONS     0
#define ASM_GNU_SYNTAX             0
#define ASM_HASH_IMMEDIATES        0
#define ASM_HASH_NEEDS_VALUE       0
#define ASM_HASH_COMMENTS          0
#define ASM_AT_COMMENTS            0
#define ASM_SLASH_COMMENTS         0
#define ASM_DOLLAR_IMMEDIATES      0
#define ASM_DARWIN_LOCALS          0
#define ASM_DARWIN_ARGUMENTS       0
#define ASM_QUESTION_NAMES         0
#define ASM_AT_NAMES               0
#define ASM_COLON_TYPE_MARK        1
#define ASM_RESERVED_NAMES         1
#define ASM_NAMED_STATEMENTS       1
#define ASM_INTEL_ONLY             1
#define ASM_FOLDED_DECORATORS      1
#define ASM_BACKQUOTE_STRINGS      1
#define ASM_PERCENT_MACROS         1
#define ASM_WORD_JOINS             1
#define ASM_COMMENT_JOINS          1
#define ASM_SPACED_JOINS           0
#define ASM_SEMICOLONS             SEMICOLON_COMMENTS
#define ASM_PERCENT_SEPARATOR      0
#define ASM_AARCH64_GNU_KEYWORDS   0
#define ASM_AARCH64_APPLE_KEYWORDS 0
#define ASM_AARCH32_KEYWORDS       0
#define ASM_X86_GAS_KEYWORDS       0
#define ASM_X86_NASM_KEYWORDS      1
#endif /* ASM_DIALECT_* */

enum TokenType {
    LINE_COMMENT,
    COMMENT_LINE,
    COMMENT_NEWLINE,
    HASH,
    LINE_MARK,
    LINE_TEXT_MARK,
    AFTER_LABEL,
    DOLLAR,
    DOLLAR_NAME,
    AT_ATTACHED,
    TYPE_MARK,
    SEPARATOR,
    STRING_CONTENT,
    PREPROC_ARGUMENT,
    BRACKET_ARGUMENT,
    RAW_WORD,
    SECTION_NAME,
    IGNORED_TEXT,
    OPCODE_EXTENSION,
    TRAILING_ARGUMENT,
    LINE_FILE,
    PREPROC_LINE_END,
    HEADER_NAME,
    PREPROC_CONDITION,
    PREPROC_PARAMS_OPEN,
    UNCLOSED_MEMORY,
    UNCLOSED,
    UNCLOSED_BRACKET,
    UNCLOSED_INDEX,
    UNCLOSED_BRACE,
    UNCLOSED_ADDRESS,
    UNCLOSED_ARGUMENTS,
    UNCLOSED_CALL,
    UNCLOSED_RUN,
    UNCLOSED_GROUP,
    UNCLOSED_PARAMETERS,
    UNCLOSED_QUESTION,
    MISSING_OPERAND,
    MISSING_LABEL_OPERAND,
    MISSING_ARGUMENT,
    MISSING_REGISTER_ARGUMENT,
    MISSING_REGISTER,
    MISSING_ELEMENT,
    MISSING_EXPRESSION,
    MISSING_NAME,
    MISSING_IDENTIFIER,
    MISSING_SYMBOL,
    MISSING_PARAMETER,
    MISSING_RELOCATION,
    GLOBAL_LABEL_NAME,
    LOCAL_LABEL_NAME,
    NUMERIC_LABEL_NAME,
    DOLLAR_LABEL_NAME,
    DOLLAR_LABEL,
    DARWIN_ARGUMENT,
    GLUED_ARGUMENT,
    GLUED_SEPARATOR,
    GLUED_TEXT,
    GLUED_LOCAL,
    GLUED_CONTEXT,
    GLUED_EXPANSION,
    GLUED_MARK,
    GLUED_LITERAL,
    BLANK,
    JOINING_BLANK,
    KEYWORD_WORD,
    PREFIX_WORD,
    PREFIX_SEMICOLON,
    ALTMACRO_PERCENT,
    ALTMACRO_STRING,
    SUFFIX_RELOCATION_NAME,
    RELOCATION_SPECIFIER,
    RELOCATION_NAME,
    RELOCATION_COLON,
    REGISTER_ALIAS_WORD,
    NEON_ALIAS_WORD,
    SYNTAX_PREFIX,
    SYNTAX_NOPREFIX,
    REGISTER,
    ARM_REGISTER,
    SYSTEM_REGISTER,
    CONDITION,
    SHIFT_WORD,
    EXTEND_WORD,
    PREDICATE_QUALIFIER,
    SECTION_TYPE_WORD,
    REMAINDER,
    INTEL_OPERANDS,
    INTEL_TYPE_WORD,
    INTEL_PTR_WORD,
    INTEL_UNARY_WORD,
    INTEL_MULTIPLICATIVE_WORD,
    INTEL_BITWISE_WORD,
    INTEL_COMPARISON_WORD,
    CALL_ARGUMENTS,
    MACRO_LABEL_NAME,
    STATEMENT_CALL,
    BRACE_OPEN,
    OPERAND_GAP,
    PREPROC_FUNCTION,
    LIST_OPEN,
    INDEX_OPEN,
    MEMORY_COMMA,
    BRACKET_COLON,
    SEGMENT_COLON,
    RANGE_DASH,
    WRITEBACK_BANG,
    LIST_CARET,
    CALL_CLOSE,
    CALL_NEWLINE,
    CALL_RESET,
    CALL_MNEMONIC,
    PERCENT_CALL,
    CALL_GAP,
    RELOCATION_SUFFIX,
    MEMORY_ADDRESS,
    PSEUDO_PREFIX,
    DECORATOR,
    DECORATOR_OPEN,
    ELSEIF,
    ELSEIF_MACRO,
    ELSEIF_RAW,
    ELSE,
    BLOCK_END,
    END,
    STRICT_WORD,
    ADDRESS_WORD,
    ABSOLUTE_WORD,
    WRT_WORD,
    TO_WORD,
    SPECIAL_SYMBOL,
    ALIGNMENT_COLON,
    DUP_WORD,
    FLOAT_SPECIAL,
    FLOAT_OPERATOR_WORD,
    MEMORY_OPEN_WORD,
    LIST_WORD,
    CONDITIONAL_QUESTION,
    CONDITIONAL_COLON,
    UNINITIALIZED,
    ARGUMENT_REFERENCE,
    MACRO_LOCAL,
    CONTEXT_LOCAL,
    MACRO_EXPANSION,
    INTEGER,
    FLOAT,
    NUMERIC_LABEL,
    DOT_FLOAT,
    DIGIT_NAME,
    PREFIXED_FLOAT,
    FLOAT_LITERAL,
    SPECIFIED_SYMBOL,
    HASH_TYPE,
    ESCAPE_SEQUENCE,
    MARKER_REST,
    FLAGS_REST,
    MACRO_CLOSE,
    CONDITIONAL_CLOSE,
    REPEAT_CLOSE,
    MACRO_OPEN,
    IF_OPEN,
    IF_NAME_OPEN,
    IF_TEXT_OPEN,
    IF_COMPARE_OPEN,
    IF_STRINGS_OPEN,
    REPT_OPEN,
    IRP_OPEN,
    IRPC_OPEN,
    NONE_DIRECTIVE,
    REST_DIRECTIVE,
    END_DIRECTIVE,
    EXPRESSIONS_DIRECTIVE,
    OPTIONAL_EXPRESSIONS_DIRECTIVE,
    FLOATS_DIRECTIVE,
    FLOAT_SPACE_DIRECTIVE,
    NAME_DIRECTIVE,
    NAMES_DIRECTIVE,
    OPTIONAL_NAME_DIRECTIVE,
    NAME_EXPRESSIONS_DIRECTIVE,
    STRINGS_DIRECTIVE,
    STRING_DIRECTIVE,
    OPTIONAL_STRING_DIRECTIVE,
    STRING_EXPRESSIONS_DIRECTIVE,
    TEXT_DIRECTIVE,
    WORD_DIRECTIVE,
    WORDS_DIRECTIVE,
    TYPE_DIRECTIVE,
    SYMVER_DIRECTIVE,
    REGISTERS_DIRECTIVE,
    CFI_ESCAPE_DIRECTIVE,
    SEH_HANDLER_DIRECTIVE,
    ATTRIBUTE_DIRECTIVE,
    ATTRIBUTE_SUBSECTION_DIRECTIVE,
    INSN_DIRECTIVE,
    TITLE_DIRECTIVE,
    RELOC_DIRECTIVE,
    FUNC_DIRECTIVE,
    VERSION_DIRECTIVE,
    ALTMACRO,
    NOALTMACRO,
    LINKER_HINT_DIRECTIVE,
    INTEL_SYNTAX,
    ATT_SYNTAX,
    GENERIC_DIRECTIVE,
    SECTION_DIRECTIVE,
    DECLARATION_DIRECTIVE,
    COMMON_DIRECTIVE,
    BRACKET_DIRECTIVE,
    DATA_DIRECTIVE,
    ALIGN_DIRECTIVE,
    USE_DIRECTIVE,
    TIMES,
    EQU,
    IF_MACRO_OPEN,
    IF_RAW_OPEN,
    PREPROC_DIRECTIVE,
    PREPROC_INCLUDE,
    PREPROC_DEFINE,
    PREPROC_SET,
    PREPROC_ASSIGN,
    PREPROC_MACRO,
    PREPROC_LINE,
    STRUC_OPEN,
    ISTRUC_OPEN,
    STRUC_CLOSE,
    ISTRUC_CLOSE,
    AT_WORD,
    INSTRUCTION_NAME,
    FLAGS_INSTRUCTION,
    FIRST_LABEL_INSTRUCTION,
    FIRST_TWO_LABELS_INSTRUCTION,
    SECOND_LABEL_INSTRUCTION,
    LABEL_AFTER_OPTIONAL_FIRST_INSTRUCTION,
    THIRD_LABEL_INSTRUCTION,
    LABEL_AFTER_OPTIONAL_SECOND_INSTRUCTION,
    LABELS_THEN_CONDITION_INSTRUCTION,
    FIRST_CONDITION_INSTRUCTION,
    SECOND_CONDITION_INSTRUCTION,
    THIRD_CONDITION_INSTRUCTION,
    FOURTH_CONDITION_INSTRUCTION,
    FIRST_SYSTEM_INSTRUCTION,
    SECOND_SYSTEM_INSTRUCTION,
    THIRD_SYSTEM_INSTRUCTION,
    SECOND_AND_THIRD_SYSTEM_INSTRUCTION,
    THIRD_AND_FOURTH_SYSTEM_INSTRUCTION,
    SECOND_TO_FOURTH_SYSTEM_INSTRUCTION,
    THIRD_TO_FIFTH_SYSTEM_INSTRUCTION,
    MACRO_NAME,
    STRAY,
    ERROR_SENTINEL,
};

enum {
    FIRST_CLOSING_TOKEN = UNCLOSED_MEMORY,
    LAST_CLOSING_TOKEN = MISSING_RELOCATION,
    FIRST_STATEMENT_KEYWORD = MACRO_CLOSE,
    LAST_STATEMENT_KEYWORD = AT_WORD,
};

#define X86_INTEL          0x01U
#define X86_NOPREFIX       0x02U
#define DEFAULT_X86_SYNTAX (ASM_INTEL_ONLY ? X86_INTEL | X86_NOPREFIX : 0U)
#define CLOSED_INPUT_BIT   0x01U
#define X86_SYNTAX_SHIFT   1U
#define ALTMACRO_BIT       0x08U
#define CLOSED_ITEM_BIT    0x10U
#define COMMENT_LINE_BIT   0x20U
#define ENDED_INPUT_BIT    0x40U
#define OPEN_CALLS_BYTES   4U
#define BYTE_BITS          8U
#define BYTE_MASK          0xFFU

enum {
    BINARY_BASE = 2,
    OCTAL_BASE = 8,
    DECIMAL_BASE = 10,
    HEXADECIMAL_BASE = 16,
};

enum {
    ASCII_LIMIT = 128,
    SYMBOL_MASK_BITS = 64,
};

enum {
    OCTAL_ESCAPE_DIGITS = 3,
    HEX_ESCAPE_DIGITS = 2,
    DECIMAL_ESCAPE_DIGITS = 3,
    SHORT_UNICODE_DIGITS = 4,
    LONG_UNICODE_DIGITS = 8,
};

#define UPPER_CASE            0x01U
#define LOWER_CASE            0x02U
#define MIXED_CASE            (UPPER_CASE | LOWER_CASE)

#define WORD_RESERVED         0x01U
#define WORD_NAMES_LABEL      0x02U
#define WORD_NAMES_ASSIGNMENT 0x04U
#define WORD_PTR_FOLLOWS      0x08U
#define PREFIX_PLAIN          0x01U
#define PREFIX_BRACED         0x02U
#define PREFIX_INTEL          0x04U
#define DECORATOR_DASHED      0x01U
#define DECORATOR_FLAGS       0x02U
#define CASE_NO_LOWER         0x20U
#define CASE_NO_UPPER         0x40U
#define CASE_NO_MIXED         0x80U

#define ARM_CONDITION         0x01U
#define ARM_CONDITION_INFIX   0x02U
#define ARM_CARRY             0x04U
#define ARM_VECTOR_CONDITION  0x08U

#define REGISTER_INTEL        0x01U
#define REGISTER_ARRANGED     0x02U
#define REGISTER_ELEMENT      0x04U
#define REGISTER_TYPED        0x08U
#define REGISTER_APSR_BITS    0x10U
#define REGISTER_APSR_FLAGS   0x20U
#define REGISTER_LOWER_SUFFIX 0x40U
#define REGISTER_MASK         0x80U

#define APSR_NZCVQ            0x1FU
#define APSR_NZCV             0x0FU

enum SystemField {
    SYSTEM_OP0_COUNT = 4,
    SYSTEM_OP_COUNT = 8,
    CONTROL_REGISTERS = 16,
};

enum IntegerForm {
    DECIMAL_DIGITS,
    CANONICAL_DECIMAL,
    CLANG_INTEGER,
    GAS_INTEGER,
};

enum ElementBits {
    ELEMENT_B_BITS = 8,
    ELEMENT_H_BITS = 16,
    ELEMENT_S_BITS = 32,
    ELEMENT_D_BITS = 64,
    ELEMENT_Q_BITS = 128,
    MAX_ARRANGEMENT_WIDTH = 16,
};

struct Scanner {
    bool closed_input;
    bool ended_input;
    bool closed_item;
    bool comment_line;
    bool altmacro;
    unsigned char x86_syntax;
    uint32_t open_calls;
};

#include "numbers.h"
#include "words.h"

enum {
    STATEMENT_WORD_CAPACITY = WORD_LENGTH + 2,
};

#define ANY_CASE       0U
#define ANY_SCOPE      (~0U)
#define X86_SCOPES     (SCOPE_X86_GAS | SCOPE_X86_NASM)
#define ARM_SCOPES     (SCOPE_AARCH64_GNU | SCOPE_AARCH64_APPLE | SCOPE_AARCH32)
#define AARCH64_SCOPES (SCOPE_AARCH64_GNU | SCOPE_AARCH64_APPLE)

static uint32_t mixed_hash(uint32_t hash)
{
    uint32_t value = hash ^ (hash >> WORD_MIX_WIDE_SHIFT);

    value *= WORD_MIX_FIRST;
    value ^= value >> WORD_MIX_NARROW_SHIFT;
    value *= WORD_MIX_SECOND;
    return value ^ (value >> WORD_MIX_WIDE_SHIFT);
}

static size_t word_vertex(uint32_t hash)
{
    return (size_t)(((uint64_t)hash * WORD_SIDE) >> WORD_VERTEX_SHIFT);
}

static inline const char *word_name(const struct WordEntry *entry)
{
    return &WORD_TEXT[entry->name];
}

static const struct WordEntry *word_entry(const char *word)
{
    uint32_t first = WORD_FIRST_SEED;
    uint32_t second = WORD_SECOND_SEED;
    const char *text = word;
    size_t index = 0;

    if (*word == '\0') {
        return NULL;
    }
    while (*text != '\0') {
        first = (first ^ (uint32_t)(unsigned char)*text) * WORD_HASH_PRIME;
        second = (second ^ (uint32_t)(unsigned char)*text) * WORD_HASH_PRIME;
        text++;
    }
    index = (size_t)WORD_GRAPH[word_vertex(mixed_hash(first))]
        + (size_t)WORD_GRAPH[WORD_SIDE + word_vertex(mixed_hash(second))];
    if (index >= WORD_COUNT) {
        index -= WORD_COUNT;
    }
    return strcmp(word, word_name(&WORDS[index])) == 0 ? &WORDS[index] : NULL;
}

static bool case_fits(unsigned char flags, unsigned char cases)
{
    return !((cases == LOWER_CASE && (flags & CASE_NO_LOWER) != 0)
        || (cases == UPPER_CASE && (flags & CASE_NO_UPPER) != 0)
        || (cases == MIXED_CASE && (flags & CASE_NO_MIXED) != 0));
}

static const struct WordRole *next_role(const struct WordEntry *entry, enum WordKind kind,
    unsigned scopes, unsigned char cases, const struct WordRole *after)
{
    const struct WordRole *role = NULL;
    const struct WordRole *end = NULL;

    if (entry == NULL) {
        return NULL;
    }
    role = after == NULL ? &WORD_ROLES[entry->first] : after + 1;
    end = &WORD_ROLES[entry->first] + entry->count;
    while (role < end) {
        if (role->kind == kind && (scopes & role->scope) != 0 && case_fits(role->flags, cases)) {
            return role;
        }
        role++;
    }
    return NULL;
}

static const struct WordRole *word_role(const struct WordEntry *entry, enum WordKind kind,
    unsigned scopes, unsigned char cases)
{
    return next_role(entry, kind, scopes, cases, NULL);
}

struct ImplicitEnd {
    TSSymbol closer;
    TSSymbol ends;
};

static const struct ImplicitEnd IMPLICIT_ENDS[] = {
    {MACRO_CLOSE, CONDITIONAL_CLOSE},
    {MACRO_CLOSE, REPEAT_CLOSE},
    {REPEAT_CLOSE, CONDITIONAL_CLOSE},
    {MACRO_CLOSE, STRUC_CLOSE},
    {MACRO_CLOSE, ISTRUC_CLOSE},
    {REPEAT_CLOSE, STRUC_CLOSE},
    {REPEAT_CLOSE, ISTRUC_CLOSE},
    {CONDITIONAL_CLOSE, STRUC_CLOSE},
    {CONDITIONAL_CLOSE, ISTRUC_CLOSE},
    {ELSEIF, STRUC_CLOSE},
    {ELSEIF, ISTRUC_CLOSE},
    {ELSEIF_MACRO, STRUC_CLOSE},
    {ELSEIF_MACRO, ISTRUC_CLOSE},
    {ELSEIF_RAW, STRUC_CLOSE},
    {ELSEIF_RAW, ISTRUC_CLOSE},
    {ELSE, STRUC_CLOSE},
    {ELSE, ISTRUC_CLOSE},
};

static inline void advance(TSLexer *lexer)
{
    lexer->advance(lexer, false);
}

static inline void skip(TSLexer *lexer)
{
    lexer->advance(lexer, true);
}

static inline bool is_blank(int32_t codepoint)
{
    return codepoint == ' '
        || codepoint == '\t'
        || codepoint == '\f'
        || codepoint == '\v'
        || codepoint == '\r';
}

static uint32_t join_blanks(TSLexer *lexer)
{
    uint32_t count = 0;

    if (ASM_SPACED_JOINS) {
        while (is_blank(lexer->lookahead)) {
            advance(lexer);
            count++;
        }
    } else if (lexer->lookahead == '\r') {
        advance(lexer);
        count++;
    }
    return count;
}

static uint32_t join_width(TSLexer *lexer)
{
    const uint32_t width = 1 + join_blanks(lexer);

    return lexer->lookahead == '\n' ? width : 0;
}

static bool joins_line(TSLexer *lexer, bool skipping)
{
    if (join_width(lexer) == 0) {
        return false;
    }
    lexer->advance(lexer, skipping);
    return true;
}

struct NumberRead {
    uint16_t state;
    unsigned char end;
    bool synced;
    bool marked;
};

static void number_stops(struct NumberRead *number)
{
    if (number != NULL) {
        number->synced = false;
    }
}

static void number_passes(struct NumberRead *number)
{
    if (number != NULL) {
        number->marked = false;
    }
}

static bool pass_joins(TSLexer *lexer, struct NumberRead *number)
{
    while (lexer->lookahead == '\\') {
        number_passes(number);
        advance(lexer);
        if (!joins_line(lexer, false)) {
            number_stops(number);
            return false;
        }
    }
    return true;
}

static bool cross_joins(TSLexer *lexer, struct NumberRead *number)
{
    return !ASM_WORD_JOINS || pass_joins(lexer, number);
}

static bool advance_blanks(TSLexer *lexer, struct NumberRead *number)
{
    while (is_blank(lexer->lookahead) || (ASM_WORD_JOINS && lexer->lookahead == '\\')) {
        if (lexer->lookahead == '\\') {
            if (!pass_joins(lexer, number)) {
                return false;
            }
        } else {
            number_stops(number);
            number_passes(number);
            advance(lexer);
        }
    }
    return true;
}

static bool skip_joins(TSLexer *lexer)
{
    while (ASM_WORD_JOINS && lexer->lookahead == '\\') {
        skip(lexer);
        if (!joins_line(lexer, true)) {
            return false;
        }
    }
    return true;
}

static bool word_continues(TSLexer *lexer, bool (*part)(int32_t), bool *stray,
    struct NumberRead *number)
{
    if (!cross_joins(lexer, number)) {
        *stray = true;
        return false;
    }
    return part(lexer->lookahead);
}

static void advance_text(TSLexer *lexer)
{
    if (lexer->lookahead == '\\') {
        advance(lexer);
        joins_line(lexer, false);
    } else {
        advance(lexer);
    }
}

static void advance_comment(TSLexer *lexer)
{
    if (ASM_COMMENT_JOINS) {
        advance_text(lexer);
    } else {
        advance(lexer);
    }
}

struct Gap {
    uint32_t blanks;
    uint32_t line_blanks;
    uint32_t backslash_columns;
    bool glued;
    bool joined;
    bool empty_before;
};

static __attribute__((cold, noinline)) bool skip_gap_join(TSLexer *lexer, struct Gap *gap)
{
    uint32_t width = 0;

    lexer->mark_end(lexer);
    advance(lexer);
    width = 1 + join_blanks(lexer);
    if (lexer->lookahead != '\n') {
        gap->backslash_columns = width;
        return false;
    }
    if (!gap->joined) {
        gap->empty_before = lexer->get_column(lexer) == gap->line_blanks + width;
    }
    skip(lexer);
    gap->joined = true;
    gap->line_blanks = 0;
    return true;
}

static bool skip_gap(TSLexer *lexer, struct Gap *gap)
{
    while (is_blank(lexer->lookahead) || lexer->lookahead == '\\') {
        if (lexer->lookahead == '\\') {
            if (!skip_gap_join(lexer, gap)) {
                return false;
            }
            continue;
        }
        skip(lexer);
        gap->blanks++;
        gap->line_blanks++;
    }
    return true;
}

static bool starts_line(TSLexer *lexer, const struct Gap *gap, uint32_t width)
{
    return (!gap->joined || gap->empty_before)
        && lexer->get_column(lexer) == gap->line_blanks + width;
}

static inline bool is_alpha(int32_t codepoint)
{
    return (codepoint >= 'a' && codepoint <= 'z')
        || (codepoint >= 'A' && codepoint <= 'Z')
        || codepoint == '_';
}

static inline bool is_digit(int32_t codepoint)
{
    return codepoint >= '0' && codepoint <= '9';
}

static inline bool is_octal_digit(int32_t codepoint)
{
    return codepoint >= '0' && codepoint <= '7';
}

static inline bool is_hex_digit(int32_t codepoint)
{
    return is_digit(codepoint)
        || (codepoint >= 'a' && codepoint <= 'f')
        || (codepoint >= 'A' && codepoint <= 'F');
}

static inline bool is_alnum(int32_t codepoint)
{
    return is_alpha(codepoint) || is_digit(codepoint);
}

static inline bool continues_decorator(int32_t codepoint)
{
    return is_alnum(codepoint) || codepoint == '-';
}

static inline bool starts_gas_name(int32_t codepoint)
{
    return is_alpha(codepoint)
        || (ASM_QUESTION_NAMES && codepoint == '?')
        || (ASM_AT_NAMES && codepoint == '@');
}

static inline bool is_word_char(int32_t codepoint)
{
    return is_alpha(codepoint) || is_digit(codepoint) || codepoint == '.' || codepoint == '$';
}

static inline bool starts_term(int32_t codepoint)
{
    if (starts_gas_name(codepoint)
        || is_digit(codepoint)
        || codepoint == '.'
        || codepoint == '('
        || codepoint == '-'
        || codepoint == '+'
        || codepoint == '~'
        || codepoint == '!') {
        return true;
    }
    if (ASM_GNU_SYNTAX) {
        return codepoint == '\'' || codepoint == '\\' || codepoint == '"';
    }
    return codepoint == '?'
        || codepoint == '@'
        || codepoint == '$'
        || codepoint == '\''
        || codepoint == '"'
        || codepoint == '`'
        || codepoint == '%';
}

static inline bool starts_expression(int32_t codepoint)
{
    return starts_term(codepoint) || (ASM_RELOCATION_OPERATORS && codepoint == ':');
}

static inline bool starts_value(int32_t codepoint)
{
    return starts_expression(codepoint) || codepoint == ':';
}

static inline bool hash_starts_immediate(int32_t next)
{
    return ASM_HASH_IMMEDIATES && (!ASM_HASH_NEEDS_VALUE || starts_value(next));
}

static inline bool starts_argument(int32_t codepoint)
{
    if (starts_expression(codepoint)) {
        return true;
    }
    return ASM_GNU_SYNTAX && (codepoint == '%' || (ASM_DOLLAR_IMMEDIATES && codepoint == '$'));
}

static inline bool starts_operand(int32_t codepoint)
{
    if (ASM_ARM_OPERANDS && (codepoint == '[' || codepoint == '{' || codepoint == '=')) {
        return true;
    }
    return starts_argument(codepoint) || (ASM_X86_OPERANDS && !ASM_INTEL_ONLY && codepoint == '*');
}

static inline bool starts_label_operand(int32_t codepoint)
{
    return starts_argument(codepoint)
        || (ASM_ARM_OPERANDS && (codepoint == '[' || codepoint == '='));
}

static inline bool starts_register_argument(int32_t codepoint)
{
    return starts_argument(codepoint) || (ASM_ARM_OPERANDS && codepoint == '{');
}

static inline bool starts_element(int32_t codepoint)
{
    return starts_expression(codepoint) || (ASM_DOLLAR_IMMEDIATES && codepoint == '$');
}

static inline bool starts_name(int32_t codepoint)
{
    return starts_gas_name(codepoint) || codepoint == '.' || codepoint == '\\';
}

static inline bool starts_register_name(int32_t codepoint)
{
    return is_alpha(codepoint) || codepoint == '\\' || (ASM_DARWIN_ARGUMENTS && codepoint == '$');
}

static inline bool starts_symbol(int32_t codepoint)
{
    return starts_gas_name(codepoint) || codepoint == '.';
}

static inline bool starts_intel_expression(int32_t codepoint)
{
    return starts_term(codepoint)
        || (!ASM_INTEL_ONLY && codepoint == '%')
        || codepoint == '['
        || (!ASM_GNU_SYNTAX && codepoint == '&');
}

static inline bool continues_expression(int32_t codepoint)
{
    return codepoint == ')'
        || codepoint == '+'
        || codepoint == '-'
        || codepoint == '*'
        || codepoint == '/'
        || codepoint == '<'
        || codepoint == '>'
        || codepoint == '='
        || codepoint == '!'
        || codepoint == '&'
        || codepoint == '|'
        || codepoint == '^';
}

static inline bool separates_operand(int32_t codepoint)
{
    if (codepoint == '[') {
        return false;
    }
    if (codepoint == '#') {
        return ASM_HASH_IMMEDIATES && !ASM_HASH_NEEDS_VALUE;
    }
    if (codepoint == '$' && ASM_DARWIN_ARGUMENTS) {
        return true;
    }
    if (codepoint == '!') {
        return !ASM_BANG_OPERATOR;
    }
    return starts_operand(codepoint) && !continues_expression(codepoint);
}

static inline bool is_symbol_component(int32_t codepoint)
{
    uint32_t code = 0;

    if (codepoint >= ASCII_LIMIT) {
        return true;
    }
    if (codepoint < 0) {
        return false;
    }
    code = (uint32_t)codepoint;
    return ((SYMBOL_CHARACTERS[code / SYMBOL_MASK_BITS] >> (code % SYMBOL_MASK_BITS)) & 1U) != 0;
}

static inline bool scrubber_keeps_blank(int32_t codepoint)
{
    return is_symbol_component(codepoint)
        || codepoint == '"'
        || codepoint == '\''
        || codepoint == '\\';
}

static inline bool scrubs_blank(const bool *valid)
{
    return !ASM_DARWIN_ARGUMENTS && valid[JOINING_BLANK] && !valid[ERROR_SENTINEL];
}

static inline bool colon_joins(const bool *valid)
{
    return ASM_ARM_OPERANDS && !ASM_X86_OPERANDS && valid[JOINING_BLANK];
}

static inline bool separates_list(const bool *valid)
{
    return ASM_GNU_SYNTAX && valid[BLANK] && !valid[JOINING_BLANK];
}

static bool blank_fits(int32_t codepoint, const bool *valid, TSSymbol *symbol)
{
    const bool scrubbed = scrubs_blank(valid);

    if (separates_list(valid)) {
        *symbol = BLANK;
        return scrubber_keeps_blank(codepoint);
    }
    if (scrubbed && scrubber_keeps_blank(codepoint)) {
        *symbol = valid[BLANK] ? BLANK : JOINING_BLANK;
        return true;
    }
    *symbol = valid[BLANK] && !scrubbed ? BLANK : JOINING_BLANK;
    return valid[*symbol] && separates_operand(codepoint);
}

static inline bool value_continues(int32_t codepoint, const bool *valid, uint32_t blanks)
{
    return continues_expression(codepoint)
        || codepoint == '%'
        || codepoint == '?'
        || codepoint == ':'
        || codepoint == ','
        || (valid[BLANK] && blanks > 0 && separates_operand(codepoint));
}

static inline bool starts_gapped_operand(int32_t codepoint)
{
    if (ASM_GNU_SYNTAX) {
        return is_alpha(codepoint)
            || is_digit(codepoint)
            || codepoint == '.'
            || codepoint == '\\'
            || codepoint == '"';
    }
    return is_digit(codepoint)
        || codepoint == '['
        || codepoint == '$'
        || codepoint == '~'
        || codepoint == '!'
        || codepoint == '.'
        || codepoint == '@'
        || codepoint == '\''
        || codepoint == '"'
        || codepoint == '`';
}

static inline bool starts_nasm_name(int32_t codepoint)
{
    return is_alpha(codepoint) || codepoint == '.' || codepoint == '?' || codepoint == '@';
}

static inline bool continues_plain_name(int32_t codepoint)
{
    return is_word_char(codepoint) || codepoint == '?';
}

static inline bool starts_label(int32_t codepoint)
{
    if (ASM_GNU_SYNTAX) {
        return starts_gas_name(codepoint)
            || codepoint == '.'
            || is_digit(codepoint)
            || codepoint == '"';
    }
    return starts_nasm_name(codepoint)
        || codepoint == '$'
        || (ASM_PERCENT_MACROS && codepoint == '%');
}

static inline bool continues_label(int32_t codepoint);

static inline bool continues_label_name(int32_t codepoint)
{
    return continues_label(codepoint) || (ASM_AT_NAMES && codepoint == '@');
}

static inline bool continues_recovered_name(int32_t codepoint)
{
    if (!ASM_GNU_SYNTAX) {
        return continues_label(codepoint);
    }
    return is_word_char(codepoint)
        || (ASM_QUESTION_NAMES && codepoint == '?')
        || (ASM_AT_NAMES && codepoint == '@');
}

static inline bool continues_label(int32_t codepoint)
{
    if (ASM_GNU_SYNTAX) {
        return continues_plain_name(codepoint);
    }
    return is_word_char(codepoint)
        || codepoint == '#'
        || codepoint == '@'
        || codepoint == '~'
        || codepoint == '?';
}

static bool any_valid(const bool *valid, const TSSymbol *symbols, size_t count)
{
    size_t index = 0;

    while (index < count) {
        if (valid[symbols[index]]) {
            return true;
        }
        index++;
    }
    return false;
}

static bool first_valid(const bool *valid, const TSSymbol *symbols, size_t count, TSSymbol *symbol)
{
    size_t index = 0;

    while (index < count) {
        if (valid[symbols[index]]) {
            *symbol = symbols[index];
            return true;
        }
        index++;
    }
    return false;
}

static inline __attribute__((always_inline)) bool range_valid(const bool *valid, TSSymbol first,
    TSSymbol last)
{
    uint64_t word = 0;
    uint64_t seen = 0;
    size_t index = first;

    while (index + sizeof(word) <= (size_t)last + 1) {
        memcpy(&word, &valid[index], sizeof(word));
        seen |= word;
        index += sizeof(word);
    }
    while (index <= last) {
        seen |= valid[index];
        index++;
    }
    return seen != 0;
}

static inline bool statement_keyword_fits(const bool *valid)
{
    return range_valid(valid, FIRST_STATEMENT_KEYWORD, LAST_STATEMENT_KEYWORD);
}

static inline bool starts_statement(TSSymbol symbol)
{
    return symbol >= FIRST_STATEMENT_KEYWORD && symbol <= MACRO_NAME;
}

static inline bool cpp_passes(int32_t codepoint)
{
    return codepoint == '#' || codepoint == '@' || codepoint == ';';
}

static inline bool scanner_dispatches(int32_t codepoint)
{
    if (ASM_GNU_SYNTAX) {
        return codepoint == '/' || codepoint == '#' || codepoint == '@' || codepoint == ';';
    }
    return codepoint == ';';
}

static const TSSymbol PLAIN_COLONS[] = {
    ALIGNMENT_COLON,
    CONDITIONAL_COLON,
    RELOCATION_COLON,
    SEGMENT_COLON,
};

static bool closing_token(const bool *valid, TSSymbol *symbol)
{
    TSSymbol index = FIRST_CLOSING_TOKEN;

    while (index <= LAST_CLOSING_TOKEN) {
        if (valid[index]) {
            *symbol = index;
            return true;
        }
        index++;
    }
    return false;
}

static inline bool top_level_token(TSSymbol symbol)
{
    return symbol == END || starts_statement(symbol);
}

static inline bool top_level(const bool *valid)
{
    return valid[END] || range_valid(valid, FIRST_STATEMENT_KEYWORD, MACRO_NAME);
}

static inline bool closable(const bool *valid)
{
    return !valid[ERROR_SENTINEL]
        && !valid[SEPARATOR]
        && range_valid(valid, FIRST_CLOSING_TOKEN, LAST_CLOSING_TOKEN);
}

static inline bool starts_operator(int32_t codepoint)
{
    return codepoint == '+'
        || codepoint == '-'
        || codepoint == '*'
        || codepoint == '/'
        || codepoint == '<'
        || codepoint == '>'
        || codepoint == '='
        || codepoint == '!'
        || codepoint == '&'
        || codepoint == '|'
        || codepoint == '^';
}

static bool continues_parameters(int32_t codepoint, const bool *valid)
{
    if (codepoint == ')') {
        return true;
    }
    if (ASM_PERCENT_MACROS) {
        return codepoint == ','
            || codepoint == '='
            || codepoint == '&'
            || codepoint == '!'
            || codepoint == '+'
            || codepoint == '/'
            || codepoint == '$'
            || codepoint == '?'
            || codepoint == '@'
            || is_alpha(codepoint);
    }
    return codepoint == '.' || (codepoint == ',' && !valid[MISSING_PARAMETER]);
}

static bool continues_open(int32_t codepoint, const bool *valid)
{
    if (valid[UNCLOSED_RUN] || valid[UNCLOSED_CALL]) {
        return true;
    }
    if (valid[UNCLOSED_GROUP]) {
        return codepoint != ',';
    }
    if (valid[UNCLOSED_PARAMETERS] && continues_parameters(codepoint, valid)) {
        return true;
    }
    if (starts_operator(codepoint) && valid[REMAINDER]) {
        return true;
    }
    switch (codepoint) {
        case ')':
            return valid[UNCLOSED]
                || valid[UNCLOSED_ARGUMENTS]
                || valid[UNCLOSED_CALL]
                || valid[UNCLOSED_MEMORY];
        case ']':
            return valid[UNCLOSED_BRACKET] || valid[UNCLOSED_INDEX] || valid[UNCLOSED_ADDRESS];
        case '}':
            return valid[UNCLOSED_BRACE];
        case ',':
            return valid[UNCLOSED_BRACKET]
                || valid[UNCLOSED_ARGUMENTS]
                || valid[UNCLOSED_CALL]
                || valid[UNCLOSED_BRACE]
                || (valid[UNCLOSED_MEMORY] && !valid[REGISTER])
                || (ASM_PERCENT_MACROS && valid[UNCLOSED_ADDRESS]);
        case ':':
            return valid[UNCLOSED_QUESTION];
        case '%':
            return ASM_X86_OPERANDS && !ASM_INTEL_ONLY && valid[REGISTER];
        default:
            return false;
    }
}

static bool starts_missing_operand(int32_t codepoint, const bool *valid)
{
    if (ASM_X86_OPERANDS && valid[INTEL_TYPE_WORD]) {
        return starts_intel_expression(codepoint) || codepoint == '$';
    }
    return starts_operand(codepoint);
}

static bool starts_missing_expression(int32_t codepoint, const bool *valid)
{
    if (ASM_X86_OPERANDS && valid[INTEL_TYPE_WORD]) {
        return starts_intel_expression(codepoint);
    }
    return starts_expression(codepoint);
}

static bool missing_continues(int32_t codepoint, const bool *valid)
{
    return (valid[MISSING_OPERAND] && starts_missing_operand(codepoint, valid))
        || (valid[MISSING_LABEL_OPERAND] && starts_label_operand(codepoint))
        || (valid[MISSING_ARGUMENT] && starts_argument(codepoint))
        || (valid[MISSING_REGISTER_ARGUMENT] && starts_register_argument(codepoint))
        || (valid[MISSING_REGISTER] && starts_register_name(codepoint))
        || (valid[MISSING_ELEMENT] && starts_element(codepoint))
        || (valid[MISSING_EXPRESSION] && starts_missing_expression(codepoint, valid))
        || (valid[MISSING_NAME] && starts_name(codepoint))
        || (valid[MISSING_IDENTIFIER] && starts_gas_name(codepoint))
        || (valid[MISSING_SYMBOL] && starts_symbol(codepoint))
        || (valid[MISSING_PARAMETER] && (is_alpha(codepoint) || codepoint == '.'));
}

static bool closes_before(int32_t codepoint, const bool *valid)
{
    return !missing_continues(codepoint, valid) && !continues_open(codepoint, valid);
}

static bool close_construct(TSLexer *lexer, const bool *valid)
{
    TSSymbol symbol = UNCLOSED;

    if (!closing_token(valid, &symbol)) {
        return false;
    }
    lexer->result_symbol = symbol;
    return true;
}

static inline bool at_line_end(const TSLexer *lexer)
{
    return lexer->lookahead == '\n' || lexer->eof(lexer);
}

enum ScanDecision {
    SCAN_UNDECIDED,
    SCAN_FOUND,
    SCAN_NOT_FOUND,
};

static enum ScanDecision decided(bool found)
{
    return found ? SCAN_FOUND : SCAN_NOT_FOUND;
}

static enum ScanDecision text_decided(bool found)
{
    return found ? SCAN_FOUND : SCAN_UNDECIDED;
}

static bool finish_token(TSLexer *lexer, TSSymbol symbol)
{
    lexer->mark_end(lexer);
    lexer->result_symbol = symbol;
    return true;
}

static bool finish_comment(TSLexer *lexer, bool line_start)
{
    return finish_token(lexer, line_start ? COMMENT_LINE : LINE_COMMENT);
}

static bool line_comment(TSLexer *lexer, const bool *valid, bool line_start)
{
    if (!valid[LINE_COMMENT]) {
        return false;
    }
    while (!at_line_end(lexer)) {
        advance_comment(lexer);
    }
    return finish_comment(lexer, line_start);
}

static void consume_escape(TSLexer *lexer)
{
    advance(lexer);
    if (is_blank(lexer->lookahead) || lexer->lookahead == '\n') {
        joins_line(lexer, false);
    } else if (!lexer->eof(lexer)) {
        advance(lexer);
    }
}

static inline bool is_quote(int32_t codepoint)
{
    return codepoint == '"' || codepoint == '\'' || (ASM_BACKQUOTE_STRINGS && codepoint == '`');
}

static inline bool quote_escapes(int32_t quote)
{
    return !ASM_BACKQUOTE_STRINGS || quote == '`';
}

static void skip_quoted(TSLexer *lexer)
{
    const int32_t quote = lexer->lookahead;

    advance(lexer);
    while (lexer->lookahead != quote && !at_line_end(lexer)) {
        if (lexer->lookahead == '\\' && quote_escapes(quote)) {
            consume_escape(lexer);
        } else {
            advance_text(lexer);
        }
    }
    if (lexer->lookahead == quote) {
        advance(lexer);
    }
}

static void skip_block_comment(TSLexer *lexer)
{
    advance(lexer);
    while (!lexer->eof(lexer)) {
        const bool star = lexer->lookahead == '*';

        advance(lexer);
        if (star && lexer->lookahead == '/') {
            advance(lexer);
            return;
        }
    }
}

static bool directive_follows(TSLexer *lexer)
{
    if (!advance_blanks(lexer, NULL) || lexer->lookahead != '.') {
        return false;
    }
    advance(lexer);
    return is_alpha(lexer->lookahead);
}

static bool at_specifier_follows(TSLexer *lexer);

static bool scan_at(TSLexer *lexer, const bool *valid, bool recovering, bool glued, bool closing,
    bool line_start)
{
    advance(lexer);
    if (!recovering) {
        if (glued && valid[AT_ATTACHED] && !ASM_AT_NAMES) {
            return finish_token(lexer, AT_ATTACHED);
        }
        if (glued && valid[AT_ATTACHED]) {
            lexer->mark_end(lexer);
            lexer->result_symbol = AT_ATTACHED;
            return at_specifier_follows(lexer);
        }
        if (!ASM_COLON_TYPE_MARK
            && valid[TYPE_MARK]
            && (is_alpha(lexer->lookahead) || is_digit(lexer->lookahead))) {
            return finish_token(lexer, TYPE_MARK);
        }
    }
    if (ASM_AT_COMMENTS) {
        return line_comment(lexer, valid, line_start);
    }
    return closing && closes_before('@', valid) && close_construct(lexer, valid);
}

static bool semicolon_comment(TSLexer *lexer, const bool *valid, bool line_start)
{
    if (!valid[LINE_COMMENT]) {
        return false;
    }
    while (!at_line_end(lexer)) {
        if (lexer->lookahead != ';') {
            advance_comment(lexer);
            continue;
        }
        lexer->mark_end(lexer);
        advance(lexer);
        if (directive_follows(lexer)) {
            lexer->result_symbol = LINE_COMMENT;
            return true;
        }
    }
    return finish_comment(lexer, line_start);
}

static bool scan_semicolon(TSLexer *lexer, const bool *valid, bool recovering, bool closing,
    bool line_start)
{
    if (valid[PREFIX_SEMICOLON] && !recovering) {
        advance(lexer);
        return finish_token(lexer, PREFIX_SEMICOLON);
    }
    if (ASM_SEMICOLONS == SEMICOLON_SEPARATES && closing) {
        return close_construct(lexer, valid);
    }
    advance(lexer);
    if (ASM_SEMICOLONS == SEMICOLON_COMMENTS) {
        return line_comment(lexer, valid, line_start);
    }
    if (ASM_SEMICOLONS == SEMICOLON_SEPARATES) {
        if (!valid[SEPARATOR]) {
            return false;
        }
        return finish_token(lexer, SEPARATOR);
    }
    if (closing || (valid[SEPARATOR] && !recovering)) {
        if (!closing) {
            lexer->mark_end(lexer);
        }
        if (directive_follows(lexer)) {
            if (closing) {
                return close_construct(lexer, valid);
            }
            lexer->result_symbol = SEPARATOR;
            return true;
        }
    }
    return semicolon_comment(lexer, valid, line_start);
}

static void take_escape_digits(TSLexer *lexer, bool (*digit)(int32_t), uint32_t limit)
{
    uint32_t count = 0;

    while (count < limit && digit(lexer->lookahead)) {
        advance(lexer);
        lexer->mark_end(lexer);
        count++;
    }
}

static void take_escape_number(TSLexer *lexer, bool (*digit)(int32_t), uint32_t limit)
{
    if (lexer->lookahead != '{') {
        take_escape_digits(lexer, digit, limit);
        return;
    }
    advance(lexer);
    while (digit(lexer->lookahead)) {
        advance(lexer);
    }
    if (lexer->lookahead == '}') {
        advance(lexer);
        lexer->mark_end(lexer);
    }
}

static bool scan_escape(TSLexer *lexer)
{
    const int32_t first = lexer->lookahead;

    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = ESCAPE_SEQUENCE;
    if (is_octal_digit(first)) {
        take_escape_digits(lexer, is_octal_digit, OCTAL_ESCAPE_DIGITS - 1);
    } else if (ASM_GNU_SYNTAX) {
        if (first == 'x' || first == 'X') {
            take_escape_digits(lexer, is_hex_digit, UINT32_MAX);
        }
    } else if (first == 'o') {
        take_escape_number(lexer, is_octal_digit, OCTAL_ESCAPE_DIGITS);
    } else if (first == 'x' || first == 'X') {
        take_escape_number(lexer, is_hex_digit, HEX_ESCAPE_DIGITS);
    } else if (first == 'd') {
        take_escape_number(lexer, is_digit, DECIMAL_ESCAPE_DIGITS);
    } else if (first == 'u') {
        take_escape_number(lexer, is_hex_digit, SHORT_UNICODE_DIGITS);
    } else if (first == 'U') {
        take_escape_number(lexer, is_hex_digit, LONG_UNICODE_DIGITS);
    } else if (first == '^' && !at_line_end(lexer)) {
        advance(lexer);
        lexer->mark_end(lexer);
    }
    return true;
}

static bool scan_string_content(TSLexer *lexer, const bool *valid)
{
    const int32_t quote = ASM_BACKQUOTE_STRINGS ? '`' : '"';
    bool consumed = false;

    if (at_line_end(lexer) && valid[UNCLOSED]) {
        return finish_token(lexer, UNCLOSED);
    }
    while (lexer->lookahead != quote && !at_line_end(lexer)) {
        if (lexer->lookahead == '\\') {
            lexer->mark_end(lexer);
            advance(lexer);
            if (!joins_line(lexer, false) && !at_line_end(lexer)) {
                if (!consumed && valid[ESCAPE_SEQUENCE]) {
                    return scan_escape(lexer);
                }
                lexer->result_symbol = STRING_CONTENT;
                return consumed;
            }
        } else {
            advance(lexer);
        }
        consumed = true;
    }
    if (!consumed) {
        return false;
    }
    return finish_token(lexer, STRING_CONTENT);
}

static uint32_t skip_blanks(TSLexer *lexer)
{
    uint32_t count = 0;

    while (is_blank(lexer->lookahead)) {
        skip(lexer);
        count++;
    }
    return count;
}

static void consume_quoted(TSLexer *lexer)
{
    skip_quoted(lexer);
    lexer->mark_end(lexer);
}

static bool skip_call_parentheses(TSLexer *lexer)
{
    uint32_t depth = 0;

    do {
        if (at_line_end(lexer) || lexer->lookahead == ';') {
            return false;
        }
        if (is_quote(lexer->lookahead)) {
            skip_quoted(lexer);
            continue;
        }
        if (lexer->lookahead == '(') {
            depth++;
        } else if (lexer->lookahead == ')') {
            depth--;
        }
        advance_text(lexer);
    } while (depth > 0);
    return true;
}

static bool preproc_line_comment(TSLexer *lexer, const bool *valid)
{
    if (!valid[LINE_COMMENT]) {
        return false;
    }
    while (!at_line_end(lexer)) {
        if (lexer->lookahead == '\\') {
            advance(lexer);
            joins_line(lexer, false);
        } else {
            advance(lexer);
        }
    }
    return finish_token(lexer, LINE_COMMENT);
}

static bool raw_stops(int32_t codepoint, TSSymbol symbol)
{
    if (!ASM_GNU_SYNTAX && codepoint == ';') {
        return true;
    }
    if (symbol == SECTION_NAME) {
        return is_blank(codepoint)
            || codepoint == ','
            || codepoint == ';'
            || (ASM_HASH_COMMENTS && codepoint == '#')
            || (ASM_AT_COMMENTS && codepoint == '@');
    }
    if (symbol == RAW_WORD) {
        return is_blank(codepoint) || codepoint == '=' || codepoint == ']';
    }
    return symbol == BRACKET_ARGUMENT && codepoint == ']';
}

static bool line_file_starts(const TSLexer *lexer, const struct Gap *gap)
{
    const int32_t first = lexer->lookahead;

    return !at_line_end(lexer)
        && !raw_stops(first, LINE_FILE)
        && !is_quote(first)
        && (gap->blanks > 0 || (first != '+' && first != '-'));
}

static bool raw_text_starts(const TSLexer *lexer, TSSymbol symbol)
{
    return !at_line_end(lexer)
        && !raw_stops(lexer->lookahead, symbol)
        && ((symbol != RAW_WORD && symbol != SECTION_NAME) || !is_quote(lexer->lookahead));
}

static bool scan_raw_text(TSLexer *lexer, TSSymbol symbol, bool taken)
{
    bool marked = taken;

    lexer->mark_end(lexer);
    while (!at_line_end(lexer) && !raw_stops(lexer->lookahead, symbol)) {
        if (symbol != SECTION_NAME && is_quote(lexer->lookahead)) {
            consume_quoted(lexer);
            marked = true;
        } else if (lexer->lookahead == '\\') {
            advance(lexer);
            if (!joins_line(lexer, false)) {
                lexer->mark_end(lexer);
                marked = true;
            }
        } else if (ASM_GNU_SYNTAX && lexer->lookahead == '/') {
            advance(lexer);
            if (lexer->lookahead == '/' || lexer->lookahead == '*') {
                break;
            }
            lexer->mark_end(lexer);
            marked = true;
        } else if (is_blank(lexer->lookahead)) {
            advance(lexer);
        } else {
            advance(lexer);
            lexer->mark_end(lexer);
            marked = true;
        }
    }
    lexer->result_symbol = symbol;
    return marked;
}

static bool raw_word_fits(const bool *valid, TSSymbol *symbol)
{
    if (valid[BRACKET_ARGUMENT]) {
        *symbol = BRACKET_ARGUMENT;
        return true;
    }
    if (valid[RAW_WORD] || valid[SECTION_NAME]) {
        *symbol = valid[RAW_WORD] ? RAW_WORD : SECTION_NAME;
        return true;
    }
    return false;
}

static bool header_name(TSLexer *lexer)
{
    while (lexer->lookahead != '>' && !at_line_end(lexer)) {
        advance(lexer);
    }
    if (lexer->lookahead == '>') {
        advance(lexer);
    }
    return finish_token(lexer, HEADER_NAME);
}

static enum ScanDecision scan_preproc_rest(TSLexer *lexer, const bool *valid)
{
    const bool trailing_blanks = is_blank(lexer->lookahead);
    bool taken = false;

    if (lexer->lookahead == '(' && valid[PREPROC_PARAMS_OPEN]) {
        advance(lexer);
        return decided(finish_token(lexer, PREPROC_PARAMS_OPEN));
    }
    skip_blanks(lexer);
    if (at_line_end(lexer)) {
        if (trailing_blanks && valid[PREPROC_LINE_END]) {
            return decided(finish_token(lexer, PREPROC_LINE_END));
        }
        if (valid[END] && lexer->eof(lexer)) {
            return decided(finish_token(lexer, END));
        }
        return SCAN_UNDECIDED;
    }
    if (!raw_text_starts(lexer, PREPROC_ARGUMENT)) {
        return SCAN_UNDECIDED;
    }
    if (lexer->lookahead == '<' && valid[HEADER_NAME]) {
        return decided(header_name(lexer));
    }
    if (lexer->lookahead == '"' && valid[HEADER_NAME]) {
        return SCAN_UNDECIDED;
    }
    if (ASM_GNU_SYNTAX && lexer->lookahead == '/') {
        advance(lexer);
        if (lexer->lookahead == '/') {
            return decided(preproc_line_comment(lexer, valid));
        }
        if (lexer->lookahead == '*') {
            return SCAN_NOT_FOUND;
        }
        lexer->mark_end(lexer);
        taken = true;
    }
    return text_decided(scan_raw_text(lexer, PREPROC_ARGUMENT, taken));
}

static inline bool parameter_fits(const bool *valid)
{
    return valid[UNCLOSED_PARAMETERS] || valid[MISSING_PARAMETER];
}

static bool needs_second_character(int32_t first, const bool *valid)
{
    if (parameter_fits(valid)) {
        return ASM_PERCENT_MACROS ? first == '/' || first == '$' || first == '?' : first == '.';
    }
    if (valid[REMAINDER]
        && ((first == '=' && ASM_GNU_SYNTAX) || (first == '!' && !ASM_BANG_OPERATOR))) {
        return true;
    }
    if (first == '.') {
        return valid[MISSING_NAME] || valid[MISSING_SYMBOL];
    }
    return ASM_GNU_SYNTAX ? first == '\\' : first == '?';
}

static bool argument_name_follows(TSLexer *lexer)
{
    if (lexer->lookahead == '.') {
        advance(lexer);
    }
    return is_alpha(lexer->lookahead);
}

static bool token_follows(TSLexer *lexer)
{
    const int32_t first = lexer->lookahead;

    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return false;
    }
    if (first == '=' || first == '!') {
        return lexer->lookahead == '=';
    }
    if (first == '\\') {
        return lexer->lookahead == '@' || lexer->lookahead == '+' || argument_name_follows(lexer);
    }
    if (first == '?') {
        return continues_label(lexer->lookahead);
    }
    return is_alpha(lexer->lookahead);
}

static bool parameter_follows(TSLexer *lexer)
{
    const int32_t first = lexer->lookahead;

    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return false;
    }
    if (first == '.') {
        return lexer->lookahead == '.';
    }
    if (first == '/') {
        return advance_blanks(lexer, NULL) && is_alpha(lexer->lookahead);
    }
    if (first == '?') {
        return continues_label(lexer->lookahead);
    }
    return is_alpha(lexer->lookahead)
        || lexer->lookahead == '@'
        || lexer->lookahead == '?'
        || lexer->lookahead == '$';
}

static void record_word_char(int32_t codepoint, char *word, size_t *length)
{
    int32_t lower = codepoint;

    if (word == NULL) {
        return;
    }
    if (lower >= 'A' && lower <= 'Z') {
        lower += 'a' - 'A';
    }
    if (*length + 1 < STATEMENT_WORD_CAPACITY) {
        word[*length] = (char)lower;
        (*length)++;
    }
}

static void take_word_char(TSLexer *lexer, char *word, size_t *length)
{
    record_word_char(lexer->lookahead, word, length);
    advance(lexer);
}

static void read_alnum(TSLexer *lexer, char *word)
{
    size_t length = 0;
    bool stray = false;

    while (word_continues(lexer, is_alnum, &stray, NULL)) {
        if (length + 1 < STATEMENT_WORD_CAPACITY) {
            word[length] = (char)lexer->lookahead;
            length++;
        }
        advance(lexer);
    }
    word[stray ? 0 : length] = '\0';
}

static bool is_flag_word(const char *word)
{
    char lower[STATEMENT_WORD_CAPACITY] = {0};
    size_t index = 0;

    while (word[index] != '\0' && index + 1 < STATEMENT_WORD_CAPACITY) {
        lower[index] = (char)(word[index] >= 'A' && word[index] <= 'Z' ? word[index] + ('a' - 'A')
                                                                       : word[index]);
        index++;
    }
    return word_role(word_entry(lower), KIND_DEFAULT_FLAGS, ANY_SCOPE, ANY_CASE) != NULL;
}

static bool read_default_flag(TSLexer *lexer)
{
    char flag[STATEMENT_WORD_CAPACITY] = {0};

    if (ASM_PERCENT_MACROS && lexer->lookahead == '%') {
        advance(lexer);
        while (continues_label(lexer->lookahead)
            || lexer->lookahead == '$'
            || lexer->lookahead == '%') {
            advance(lexer);
        }
        return true;
    }
    read_alnum(lexer, flag);
    return is_flag_word(flag);
}

static bool default_flags_follow(TSLexer *lexer)
{
    if (!advance_blanks(lexer, NULL) || lexer->lookahead != '=') {
        return false;
    }
    advance(lexer);
    if (!advance_blanks(lexer, NULL)) {
        return false;
    }
    if (lexer->lookahead == '}') {
        return true;
    }
    while (read_default_flag(lexer)) {
        if (!advance_blanks(lexer, NULL)) {
            return false;
        }
        if (lexer->lookahead != ',') {
            return true;
        }
        advance(lexer);
        if (!advance_blanks(lexer, NULL)) {
            return false;
        }
    }
    return false;
}

static bool is_prefix(const struct WordEntry *entry, unsigned char x86_syntax)
{
    const struct WordRole *role = word_role(entry, KIND_PREFIXES, ANY_SCOPE, ANY_CASE);

    return role != NULL
        && (role->flags & PREFIX_PLAIN) != 0
        && ((role->flags & PREFIX_INTEL) == 0 || (x86_syntax & X86_INTEL) != 0);
}

static bool is_pseudo_prefix(const struct WordEntry *entry)
{
    const struct WordRole *role = word_role(entry, KIND_PREFIXES, ANY_SCOPE, ANY_CASE);

    return role != NULL && (role->flags & PREFIX_BRACED) != 0;
}

static bool pseudo_prefix_follows(TSLexer *lexer)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool stray = false;

    while (word_continues(lexer, is_alnum, &stray, NULL)) {
        take_word_char(lexer, word, &length);
    }
    return !stray && is_pseudo_prefix(word_entry(word));
}

enum ClosingDecision {
    CLOSING_UNDECIDED,
    CLOSING_CLOSES,
    CLOSING_STAYS_OPEN,
};

static enum ClosingDecision closing_decision(TSLexer *lexer, const bool *valid, bool closing)
{
    if (!closing) {
        return CLOSING_UNDECIDED;
    }
    lexer->mark_end(lexer);
    if (at_line_end(lexer)) {
        return CLOSING_CLOSES;
    }
    if (scanner_dispatches(lexer->lookahead)) {
        return CLOSING_UNDECIDED;
    }
    if (closes_before(lexer->lookahead, valid)) {
        return CLOSING_CLOSES;
    }
    if (!needs_second_character(lexer->lookahead, valid)) {
        return CLOSING_UNDECIDED;
    }
    if (parameter_fits(valid) ? parameter_follows(lexer) : token_follows(lexer)) {
        return CLOSING_STAYS_OPEN;
    }
    return CLOSING_CLOSES;
}

static inline bool label_allowed(const bool *valid, TSSymbol symbol)
{
    return valid[symbol] && !valid[AFTER_LABEL];
}

static bool label_fits(const bool *valid)
{
    return valid[GLOBAL_LABEL_NAME]
        || valid[LOCAL_LABEL_NAME]
        || valid[NUMERIC_LABEL_NAME]
        || valid[DOLLAR_LABEL_NAME];
}

static bool statement_role_fits(const bool *valid)
{
    return valid[INSTRUCTION_NAME] || valid[MACRO_NAME] || statement_keyword_fits(valid);
}

static bool line_comment_starts(const bool *valid, bool recovering, bool line_start)
{
    return line_start || (!recovering && statement_role_fits(valid));
}

static bool scan_slash(TSLexer *lexer, const bool *valid, bool recovering, bool closing,
    bool line_start)
{
    advance(lexer);
    if (lexer->lookahead == '/'
        || (ASM_SLASH_COMMENTS
            && lexer->lookahead != '*'
            && line_comment_starts(valid, recovering, line_start))) {
        return line_comment(lexer, valid, line_start);
    }
    if (closing && lexer->lookahead != '*' && closes_before('/', valid)) {
        return close_construct(lexer, valid);
    }
    return false;
}

static bool statement_word_fits(TSLexer *lexer, const bool *valid)
{
    return (label_fits(valid) || statement_role_fits(valid)) && starts_label(lexer->lookahead);
}

static bool scan_end_of_input(TSLexer *lexer, const bool *valid, bool recovering, bool closed_input,
    bool *closes_input)
{
    if (recovering && closed_input) {
        return false;
    }
    if (valid[END] && !recovering) {
        *closes_input = true;
        return finish_token(lexer, END);
    }
    if (valid[BLOCK_END] || recovering || !label_fits(valid)) {
        *closes_input = true;
        return finish_token(lexer, BLOCK_END);
    }
    return false;
}

static uint16_t number_next(const struct NumberRead *read, int32_t codepoint)
{
    if (codepoint < 0 || (size_t)codepoint >= sizeof(NUMBER_CLASSES)) {
        return 0;
    }
    return NUMBER_NEXT[read->state][NUMBER_CLASSES[codepoint]];
}

static bool number_accepts(const struct NumberRead *read, int32_t codepoint)
{
    return number_next(read, codepoint) != 0;
}

static bool number_starts(struct NumberRead *read, int32_t first, const bool *valid)
{
    unsigned tokens = 0;
    size_t index = 0;

    read->state = NUMBER_STARTS[NUMBER_ALL_TOKENS];
    if (!number_accepts(read, first)) {
        return false;
    }
    while (index < NUMBER_TOKEN_COUNT) {
        if (valid[NUMBER_TOKENS[index]]) {
            tokens |= 1U << index;
        }
        index++;
    }
    read->state = NUMBER_STARTS[tokens];
    read->end = NUMBER_NO_END;
    read->synced = true;
    read->marked = false;
    return number_accepts(read, first);
}

static void number_take(TSLexer *lexer, struct NumberRead *read)
{
    read->state = number_next(read, lexer->lookahead);
    advance(lexer);
    if (NUMBER_ENDS[read->state] != NUMBER_NO_END) {
        read->end = NUMBER_ENDS[read->state];
    }
    read->marked = NUMBER_ENDS[read->state] != NUMBER_NO_END
        && NUMBER_ENDS[read->state] != NUMBER_RIVAL_END;
    if (read->marked) {
        lexer->mark_end(lexer);
    }
}

static void number_advance(TSLexer *lexer, struct NumberRead *read)
{
    if (read != NULL && read->synced && number_accepts(read, lexer->lookahead)) {
        number_take(lexer, read);
        return;
    }
    number_stops(read);
    number_passes(read);
    advance(lexer);
}

static void take_number_char(TSLexer *lexer, char *word, size_t *length, struct NumberRead *read)
{
    record_word_char(lexer->lookahead, word, length);
    number_advance(lexer, read);
}

static bool number_follows(TSLexer *lexer, struct NumberRead *read)
{
    return pass_joins(lexer, read) && number_accepts(read, lexer->lookahead);
}

static bool number_finish(TSLexer *lexer, const struct NumberRead *read)
{
    if (read->end == NUMBER_NO_END || read->end == NUMBER_RIVAL_END) {
        return false;
    }
    lexer->result_symbol = NUMBER_TOKENS[read->end - 1];
    return true;
}

static bool number_rest(TSLexer *lexer, struct NumberRead *read)
{
    while (read->synced && number_follows(lexer, read)) {
        number_take(lexer, read);
    }
    return number_finish(lexer, read);
}

static bool number_covers(const struct NumberRead *read)
{
    return read != NULL && read->marked;
}

static bool scan_number(TSLexer *lexer, struct NumberRead *read)
{
    number_take(lexer, read);
    return number_rest(lexer, read);
}

static bool read_quoted_label(TSLexer *lexer, TSSymbol *symbol)
{
    const char *const local_prefix = ASM_DARWIN_LOCALS ? "L" : ".L";
    size_t matched = 0;
    size_t length = 0;

    advance(lexer);
    while (lexer->lookahead != '"') {
        if (at_line_end(lexer)) {
            return false;
        }
        if (matched == length
            && local_prefix[matched] != '\0'
            && lexer->lookahead == local_prefix[matched]) {
            matched++;
        }
        if (lexer->lookahead == '\\') {
            advance(lexer);
            if (at_line_end(lexer)) {
                return false;
            }
        }
        advance(lexer);
        length++;
    }
    advance(lexer);
    *symbol = local_prefix[matched] == '\0' ? LOCAL_LABEL_NAME : GLOBAL_LABEL_NAME;
    return true;
}

static bool read_nasm_name_start(TSLexer *lexer, char *word, size_t *length, bool *local,
    struct NumberRead *number)
{
    int32_t first = 0;
    unsigned dollars = 0;

    if (ASM_PERCENT_MACROS && lexer->lookahead == '%') {
        take_number_char(lexer, word, length, number);
        if (!cross_joins(lexer, number)) {
            return false;
        }
    }
    while (lexer->lookahead == '$') {
        dollars++;
        take_number_char(lexer, word, length, number);
        if (!cross_joins(lexer, number)) {
            return false;
        }
    }
    first = lexer->lookahead;
    if (dollars > 1) {
        return continues_label(first);
    }
    if (!starts_nasm_name(first) && !(dollars == 1 && is_digit(first))) {
        return false;
    }
    *local = first == '.';
    take_number_char(lexer, word, length, number);
    return cross_joins(lexer, number) && (first != '?' || continues_label(lexer->lookahead));
}

static bool read_label_word(TSLexer *lexer, const bool *valid, TSSymbol *symbol, char *word,
    struct NumberRead *number, bool (*part)(int32_t))
{
    bool local = false;
    bool stray = false;
    size_t length = 0;

    if (is_digit(lexer->lookahead)) {
        while (is_digit(lexer->lookahead)) {
            number_advance(lexer, number);
        }
        *symbol = NUMERIC_LABEL_NAME;
        if (lexer->lookahead == '$' && valid[DOLLAR_LABEL_NAME]) {
            number_advance(lexer, number);
            *symbol = DOLLAR_LABEL_NAME;
        }
        return true;
    }
    if (ASM_GNU_SYNTAX && lexer->lookahead == '"') {
        return read_quoted_label(lexer, symbol);
    }
    if (!ASM_GNU_SYNTAX) {
        if (!read_nasm_name_start(lexer, word, &length, &local, number)) {
            return false;
        }
    } else if (lexer->lookahead == '.') {
        take_number_char(lexer, word, &length, number);
        local = !ASM_DARWIN_LOCALS && lexer->lookahead == 'L';
        if (!part(lexer->lookahead)) {
            return false;
        }
    } else {
        local = ASM_DARWIN_LOCALS && lexer->lookahead == 'L';
    }
    while (word_continues(lexer, part, &stray, number)) {
        take_number_char(lexer, word, &length, number);
    }
    if (stray) {
        return false;
    }
    *symbol = GLOBAL_LABEL_NAME;
    if (local) {
        *symbol = LOCAL_LABEL_NAME;
    }
    return true;
}

static struct NumberRead *number_tracking(struct NumberRead *read, int32_t first, const bool *valid)
{
    return number_starts(read, first, valid) ? read : NULL;
}

static bool number_after_word(TSLexer *lexer, struct NumberRead *number)
{
    return number != NULL && number_rest(lexer, number);
}

static bool scan_stray_label(TSLexer *lexer, const bool *valid)
{
    TSSymbol symbol = GLOBAL_LABEL_NAME;
    char word[STATEMENT_WORD_CAPACITY] = {0};
    struct NumberRead read;
    struct NumberRead *number = number_tracking(&read, lexer->lookahead, valid);

    if (!read_label_word(lexer, valid, &symbol, word, number, continues_recovered_name)) {
        return number_after_word(lexer, number);
    }
    if (!advance_blanks(lexer, number) || lexer->lookahead != ':') {
        return number_after_word(lexer, number);
    }
    advance(lexer);
    return finish_token(lexer, STRAY);
}

static const struct WordRole *cpp_directive(TSLexer *lexer)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};

    if (!advance_blanks(lexer, NULL)) {
        return NULL;
    }
    read_alnum(lexer, word);
    return word_role(word_entry(word), KIND_CPP_DIRECTIVES, ANY_SCOPE, ANY_CASE);
}

static TSSymbol line_mark(TSLexer *lexer)
{
    const bool text = !ASM_GNU_SYNTAX && is_blank(lexer->lookahead);

    lexer->mark_end(lexer);
    while (is_blank(lexer->lookahead)) {
        advance(lexer);
    }
    if (is_digit(lexer->lookahead)) {
        return LINE_MARK;
    }
    return text ? LINE_TEXT_MARK : 0;
}

static bool scan_hash_type(TSLexer *lexer)
{
    while (is_word_char(lexer->lookahead)) {
        advance(lexer);
    }
    return finish_token(lexer, HASH_TYPE);
}

static bool scan_hash(TSLexer *lexer, const bool *valid, bool recovering, const struct Gap *gap,
    bool closing, bool line_start)
{
    const struct WordRole *directive = NULL;
    TSSymbol mark = 0;
    bool first = false;

    advance(lexer);
    first = !recovering
        && (valid[LINE_MARK] || valid[PREPROC_DIRECTIVE])
        && starts_line(lexer, gap, 1);
    if (valid[LINE_MARK] && first && gap->line_blanks == 0) {
        mark = line_mark(lexer);
        if (mark != 0) {
            lexer->result_symbol = mark;
            return true;
        }
    }
    if (!ASM_GNU_SYNTAX) {
        return false;
    }
    if (valid[HASH_TYPE] && !recovering && is_alnum(lexer->lookahead)) {
        return scan_hash_type(lexer);
    }
    if (ASM_HASH_IMMEDIATES && valid[HASH] && !recovering) {
        return hash_starts_immediate(lexer->lookahead) ? finish_token(lexer, HASH)
                                                       : line_comment(lexer, valid, line_start);
    }
    if (valid[PREPROC_DIRECTIVE] && first) {
        directive = cpp_directive(lexer);
        if (directive != NULL) {
            return finish_token(lexer,
                valid[directive->symbol] ? directive->symbol : PREPROC_DIRECTIVE);
        }
    }
    if (ASM_HASH_COMMENTS || line_comment_starts(valid, recovering, line_start)) {
        return line_comment(lexer, valid, line_start);
    }
    return closing && closes_before('#', valid) && close_construct(lexer, valid);
}

static const struct WordRole *statement_word(const struct WordEntry *entry)
{
    return word_role(entry, KIND_DIRECTIVES, ANY_SCOPE, ANY_CASE);
}

static const struct WordRole *operand_word(const struct WordEntry *entry)
{
    return word_role(entry, KIND_OPERAND_WORDS, ANY_SCOPE, ANY_CASE);
}

static bool has_flag(const struct WordRole *role, unsigned char flag)
{
    return role != NULL && (role->flags & flag) != 0;
}

static bool alias_case_fits(const struct WordRole *role, bool upper)
{
    return role->symbol != NEON_ALIAS_WORD || !upper;
}

static const char *find_char(const char *text, char wanted)
{
    while (*text != '\0') {
        if (*text == wanted) {
            return text;
        }
        text++;
    }
    return NULL;
}

static void copy_leading(char *target, const char *source, size_t length)
{
    size_t index = 0;

    while (index < length && source[index] != '\0') {
        target[index] = source[index];
        index++;
    }
    target[index] = '\0';
}

static const char *find_last_char(const char *text, char wanted)
{
    const char *found = NULL;

    while (*text != '\0') {
        if (*text == wanted) {
            found = text;
        }
        text++;
    }
    return found;
}

static const struct WordEntry *leading_entry(const char *word, size_t length)
{
    char text[STATEMENT_WORD_CAPACITY] = {0};

    if (length >= STATEMENT_WORD_CAPACITY) {
        return NULL;
    }
    copy_leading(text, word, length);
    return word_entry(text);
}

static const struct WordRole *x86_gas_instruction(const char *word, const struct WordEntry *entry)
{
    const struct WordRole *role = word_role(entry, KIND_INSTRUCTIONS, SCOPE_X86_GAS, ANY_CASE);
    const char *dot = find_last_char(word, '.');

    if (role != NULL
        || dot == NULL
        || dot == word
        || word_role(word_entry(dot), KIND_ENCODING_SUFFIXES, SCOPE_X86_GAS, ANY_CASE) == NULL) {
        return role;
    }
    return word_role(leading_entry(word, (size_t)(dot - word)), KIND_INSTRUCTIONS, SCOPE_X86_GAS,
        ANY_CASE);
}

enum ArmAffix {
    ARM_CONDITION_LENGTH = 2,
    ARM_INFIX_START = 3,
    ARM_INFIX_END = ARM_INFIX_START + ARM_CONDITION_LENGTH,
    ARM_INFIX_SHORTEST = ARM_INFIX_END + 1,
    ARM_TYPE_SMALLEST = 8,
    ARM_TYPE_LARGEST = 64,
};

static const struct WordRole *arm_entry(const char *word, size_t length)
{
    return word_role(leading_entry(word, length), KIND_INSTRUCTIONS, SCOPE_AARCH32, ANY_CASE);
}

static bool arm_condition(const char *text)
{
    return word_role(leading_entry(text, ARM_CONDITION_LENGTH), KIND_CONDITIONS, SCOPE_AARCH32,
               ANY_CASE)
        != NULL;
}

static bool arm_vector_condition(const char *text)
{
    return word_role(leading_entry(text, 1), KIND_VECTOR_CONDITIONS, SCOPE_AARCH32, ANY_CASE)
        != NULL;
}

static const struct WordRole *with_flag(const struct WordRole *role, unsigned char flag)
{
    return has_flag(role, flag) ? role : NULL;
}

static const struct WordRole *arm_conditional(const char *word, size_t length)
{
    const struct WordRole *entry = NULL;

    if (length <= ARM_CONDITION_LENGTH || !arm_condition(word + length - ARM_CONDITION_LENGTH)) {
        return NULL;
    }
    entry = with_flag(arm_entry(word, length - ARM_CONDITION_LENGTH), ARM_CONDITION);
    if (entry != NULL
        || length <= ARM_CONDITION_LENGTH + 1
        || word[length - ARM_CONDITION_LENGTH - 1] != 's') {
        return entry;
    }
    entry = with_flag(arm_entry(word, length - ARM_CONDITION_LENGTH - 1), ARM_CARRY);
    return has_flag(entry, ARM_CONDITION) ? entry : NULL;
}

static const struct WordRole *arm_suffixed(const char *word, size_t length)
{
    const struct WordRole *entry = arm_conditional(word, length);

    if (entry == NULL && length >= 2 && word[length - 1] == 's') {
        entry = with_flag(arm_entry(word, length - 1), ARM_CARRY);
    }
    if (entry == NULL && length >= 2 && arm_vector_condition(word + length - 1)) {
        entry = with_flag(arm_entry(word, length - 1), ARM_VECTOR_CONDITION);
    }
    return entry;
}

static const struct WordRole *arm_infixed(const char *word, size_t length)
{
    char text[STATEMENT_WORD_CAPACITY] = {0};

    if (length < ARM_INFIX_SHORTEST
        || length >= STATEMENT_WORD_CAPACITY
        || !arm_condition(word + ARM_INFIX_START)) {
        return NULL;
    }
    copy_leading(text, word, ARM_INFIX_START);
    copy_leading(text + ARM_INFIX_START, word + ARM_INFIX_END, length - ARM_INFIX_END);
    return with_flag(word_role(word_entry(text), KIND_INSTRUCTIONS, SCOPE_AARCH32, ANY_CASE),
        ARM_CONDITION_INFIX);
}

static bool arm_size(const char **cursor)
{
    const char *text = *cursor;
    unsigned value = 0;

    if (*text < '1' || *text > '9') {
        return false;
    }
    while (is_digit(*text) && value < DECIMAL_BASE * DECIMAL_BASE) {
        value = (value * DECIMAL_BASE) + (unsigned)(*text - '0');
        text++;
    }
    *cursor = text;
    return value >= ARM_TYPE_SMALLEST && value <= ARM_TYPE_LARGEST && (value & (value - 1)) == 0;
}

static bool arm_type(const char **cursor)
{
    const char *text = *cursor;

    switch (*text) {
        case 'd':
            *cursor = text + 1;
            return true;
        case 'b':
            *cursor = text + sizeof("bf16") - 1;
            return strncmp(text, "bf16", sizeof("bf16") - 1) == 0;
        case 'f':
            *cursor = text + 1;
            return !is_digit(text[1]) || arm_size(cursor);
        case 'i':
        case 'p':
        case 's':
        case 'u':
            *cursor = text + 1;
            return arm_size(cursor);
        default:
            return arm_size(cursor);
    }
}

static bool arm_qualifiers(const char *tail)
{
    const char *cursor = tail;
    unsigned elements = 0;

    if (cursor[0] == '.'
        && (cursor[1] == 'w' || cursor[1] == 'n')
        && (cursor[2] == '\0' || cursor[2] == '.')) {
        cursor += 2;
    }
    while (*cursor == '.' && elements < ASM_AARCH32_TYPE_ELEMENTS) {
        cursor++;
        if (!arm_type(&cursor)) {
            return false;
        }
        elements++;
    }
    return *cursor == '\0' && cursor != tail;
}

static const struct WordRole *aarch32_instruction(const char *word, const struct WordEntry *entry)
{
    const char *dot = find_char(word, '.');
    const size_t length = dot == NULL ? strlen(word) : (size_t)(dot - word);
    const struct WordRole *role = NULL;

    if (length == 0 || (dot != NULL && !arm_qualifiers(dot))) {
        return NULL;
    }
    role = dot == NULL ? word_role(entry, KIND_INSTRUCTIONS, SCOPE_AARCH32, ANY_CASE)
                       : arm_entry(word, length);
    if (role == NULL) {
        role = arm_suffixed(word, length);
    }
    if (role == NULL) {
        role = arm_infixed(word, length);
    }
    return role;
}

static const struct WordRole *instruction_role(const char *word, const struct WordEntry *entry)
{
    const struct WordRole *role = word_role(entry, KIND_INSTRUCTIONS, AARCH64_SCOPES, ANY_CASE);

    if (role == NULL && ASM_AARCH32_KEYWORDS) {
        role = aarch32_instruction(word, entry);
    }
    if (role == NULL && ASM_X86_GAS_KEYWORDS) {
        role = x86_gas_instruction(word, entry);
    }
    if (role == NULL) {
        role = word_role(entry, KIND_INSTRUCTIONS, SCOPE_X86_NASM, ANY_CASE);
    }
    return role;
}

static inline bool is_clause(TSSymbol symbol)
{
    return symbol == ELSEIF || symbol == ELSEIF_MACRO || symbol == ELSEIF_RAW || symbol == ELSE;
}

static bool is_suffix_relocation(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_SUFFIX_RELOCATIONS, ANY_SCOPE, cases) != NULL;
}

static bool is_relocation_name(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_RELOCATIONS, ANY_SCOPE, cases) != NULL;
}

static bool is_at_specifier(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_AT_SPECIFIERS, ANY_SCOPE, cases) != NULL;
}

static bool is_condition(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_CONDITIONS, ANY_SCOPE, cases) != NULL;
}

static bool is_macho_section_type(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_MACHO_SECTION_TYPES, ANY_SCOPE, cases) != NULL;
}

static bool is_predicate_qualifier(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_PREDICATE_QUALIFIERS, ANY_SCOPE, cases) != NULL;
}

static const struct WordRole *shift_word(const struct WordEntry *entry, unsigned char cases)
{
    const struct WordRole *first = word_role(entry, KIND_SHIFTS, ANY_SCOPE, cases);
    const struct WordRole *role = first;

    while (role != NULL && role->symbol != EXTEND_WORD) {
        role = next_role(entry, KIND_SHIFTS, ANY_SCOPE, cases, role);
    }
    return role != NULL ? role : first;
}

static bool scan_register_alias_word(TSLexer *lexer, const bool *valid)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool upper = false;
    const struct WordRole *entry = NULL;

    while (is_word_char(lexer->lookahead)) {
        upper = upper || (lexer->lookahead >= 'A' && lexer->lookahead <= 'Z');
        take_word_char(lexer, word, &length);
    }
    entry = statement_word(word_entry(word));
    if (entry == NULL || !valid[entry->symbol]) {
        return false;
    }
    if ((entry->symbol == REGISTER_ALIAS_WORD || entry->symbol == NEON_ALIAS_WORD)
        && alias_case_fits(entry, upper)) {
        return finish_token(lexer, entry->symbol);
    }
    return false;
}

static unsigned element_bits(char element)
{
    switch (element) {
        case 'b':
            return ELEMENT_B_BITS;
        case 'h':
            return ELEMENT_H_BITS;
        case 's':
            return ELEMENT_S_BITS;
        case 'd':
            return ELEMENT_D_BITS;
        case 'q':
            return ELEMENT_Q_BITS;
        default:
            return 0;
    }
}

static bool element_fits(const char *suffix)
{
    return element_bits(suffix[0]) != 0 && suffix[1] == '\0';
}

static bool arrangement_fits(const char *suffix)
{
    const char *element = suffix;
    unsigned width = 0;
    unsigned bits = 0;

    while (is_digit(*element) && width <= MAX_ARRANGEMENT_WIDTH) {
        width = (width * DECIMAL_BASE) + (unsigned)(*element - '0');
        element++;
    }
    if (!element_fits(element)) {
        return false;
    }
    bits = element_bits(*element);
    if (element == suffix) {
        return bits != ELEMENT_Q_BITS;
    }
    if (width == 0 || width > MAX_ARRANGEMENT_WIDTH || (width & (width - 1)) != 0) {
        return false;
    }
    if (bits == ELEMENT_Q_BITS) {
        return width == 1;
    }
    return width * bits == ELEMENT_D_BITS
        || width * bits == ELEMENT_Q_BITS
        || (width == 2 && bits == ELEMENT_H_BITS)
        || (width == 2 && bits == ELEMENT_B_BITS)
        || (width == 4 && bits == ELEMENT_B_BITS);
}

static bool neon_size_fits(const char *size)
{
    return strcmp(size, "8") == 0
        || strcmp(size, "16") == 0
        || strcmp(size, "32") == 0
        || strcmp(size, "64") == 0;
}

static bool neon_type_fits(const char *suffix)
{
    switch (suffix[0]) {
        case 'i':
        case 'p':
        case 's':
        case 'u':
            return neon_size_fits(suffix + 1);
        case 'f':
            return suffix[1] == '\0' || neon_size_fits(suffix + 1);
        case 'd':
            return suffix[1] == '\0';
        case 'b':
            return strcmp(suffix, "bf16") == 0;
        default:
            return neon_size_fits(suffix);
    }
}

static bool suffix_fits(const char *suffix, unsigned char flags)
{
    return ((flags & REGISTER_ARRANGED) != 0 && arrangement_fits(suffix))
        || ((flags & REGISTER_ELEMENT) != 0 && element_fits(suffix))
        || ((flags & REGISTER_TYPED) != 0 && neon_type_fits(suffix));
}

static const struct WordRole *register_role(const char *word, const struct WordEntry *entry,
    unsigned scopes)
{
    char head[STATEMENT_WORD_CAPACITY] = {0};
    const char *dot = find_char(word, '.');
    const struct WordEntry *head_entry = NULL;
    const struct WordRole *role = word_role(entry, KIND_REGISTERS, scopes, ANY_CASE);

    if (role != NULL || dot == NULL) {
        return role;
    }
    copy_leading(head, word, (size_t)(dot - word));
    head_entry = word_entry(head);
    role = word_role(head_entry, KIND_REGISTERS, scopes, ANY_CASE);
    while (role != NULL && !suffix_fits(dot + 1, role->flags)) {
        role = next_role(head_entry, KIND_REGISTERS, scopes, ANY_CASE, role);
    }
    return role;
}

static const struct WordRole *x86_register(const char *word, const struct WordEntry *entry,
    unsigned char x86_syntax)
{
    const struct WordRole *role = register_role(word, entry, X86_SCOPES);

    if (role == NULL || ((role->flags & REGISTER_INTEL) != 0 && (x86_syntax & X86_INTEL) == 0)) {
        return NULL;
    }
    return role;
}

static unsigned digit_value(char character)
{
    if (character >= '0' && character <= '9') {
        return (unsigned)(character - '0');
    }
    if (character >= 'a' && character <= 'f') {
        return (unsigned)(character - 'a') + DECIMAL_BASE;
    }
    return HEXADECIMAL_BASE;
}

static const char *take_digits(const char *digit, unsigned base, unsigned limit, unsigned *value)
{
    const char *start = digit;

    *value = 0;
    while (digit_value(*digit) < base) {
        *value = *value < limit ? (*value * base) + digit_value(*digit) : limit;
        digit++;
    }
    return digit == start ? NULL : digit;
}

static const char *integer_suffix_end(const char *suffix, enum IntegerForm form)
{
    bool unsigned_seen = false;

    if (form != CLANG_INTEGER && form != GAS_INTEGER) {
        return suffix;
    }
    if (*suffix == 'u') {
        unsigned_seen = true;
        suffix++;
    }
    if (*suffix == 'l') {
        suffix++;
        suffix += *suffix == 'l';
        suffix += form == GAS_INTEGER && !unsigned_seen && *suffix == 'u';
    }
    return suffix;
}

static bool take_number(enum IntegerForm form, const char **text, unsigned limit, unsigned *value)
{
    const bool literal = form == CLANG_INTEGER || form == GAS_INTEGER;
    const char *start = *text;
    const char *digits = start;
    const char *end = NULL;
    unsigned base = DECIMAL_BASE;

    if (literal && start[0] == '0' && (start[1] == 'x' || start[1] == 'b')) {
        base = start[1] == 'x' ? HEXADECIMAL_BASE : BINARY_BASE;
        digits = start + 2;
    } else if (literal && start[0] == '0') {
        base = OCTAL_BASE;
    }
    end = take_digits(digits, base, limit, value);
    if (end == NULL || (form == CANONICAL_DECIMAL && start[0] == '0' && end - start > 1)) {
        return false;
    }
    *text = integer_suffix_end(end, form);
    return true;
}

static bool integer_value(enum IntegerForm form, const char *text, unsigned limit, unsigned *value)
{
    return take_number(form, &text, limit, value) && *text == '\0';
}

static void take_register_index(TSLexer *lexer, unsigned indexes)
{
    char text[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    unsigned value = 0;

    if (!advance_blanks(lexer, NULL) || lexer->lookahead != '(') {
        return;
    }
    advance(lexer);
    if (!advance_blanks(lexer, NULL)) {
        return;
    }
    while (is_word_char(lexer->lookahead)) {
        take_word_char(lexer, text, &length);
    }
    if (!integer_value(CLANG_INTEGER, text, indexes, &value) || value >= indexes) {
        return;
    }
    if (advance_blanks(lexer, NULL) && lexer->lookahead == ')') {
        advance(lexer);
        lexer->mark_end(lexer);
    }
}

static bool letters_fit(const char *text, const char *letters, unsigned *seen)
{
    *seen = 0;
    while (*text != '\0') {
        const char *letter = find_char(letters, *text);
        unsigned bit = 0;

        if (letter == NULL) {
            return false;
        }
        bit = 1U << (unsigned)(letter - letters);
        if ((*seen & bit) != 0) {
            return false;
        }
        *seen |= bit;
        text++;
    }
    return *seen != 0;
}

static bool apsr_bits_fit(const char *suffix)
{
    unsigned seen = 0;

    return letters_fit(suffix, "nzcvqg", &seen)
        && ((seen & APSR_NZCVQ) == 0 || (seen & APSR_NZCVQ) == APSR_NZCVQ);
}

static bool apsr_flags_fit(const char *suffix)
{
    unsigned seen = 0;

    return letters_fit(suffix, "nzcv", &seen) && seen == APSR_NZCV;
}

static bool system_suffix_fits(const char *suffix, unsigned char flags, bool upper_tail)
{
    return ((flags & REGISTER_APSR_BITS) != 0 && apsr_bits_fit(suffix))
        || ((flags & REGISTER_APSR_FLAGS) != 0 && !upper_tail && apsr_flags_fit(suffix));
}

static bool scope_system_register(const struct WordEntry *entry, const struct WordEntry *head,
    const char *underscore, unsigned scope, bool upper_tail)
{
    const struct WordRole *role = word_role(entry, KIND_SYSTEM_REGISTERS, scope, ANY_CASE);

    if (role != NULL) {
        return (role->flags & REGISTER_LOWER_SUFFIX) == 0 || !upper_tail;
    }
    role = word_role(head, KIND_SYSTEM_REGISTERS, scope, ANY_CASE);
    return role != NULL && system_suffix_fits(underscore + 1, role->flags, upper_tail);
}

static bool take_character(const char **text, char character)
{
    if (**text != character) {
        return false;
    }
    (*text)++;
    return true;
}

static bool take_field(enum IntegerForm form, const char **text, unsigned count)
{
    unsigned value = 0;

    return take_number(form, text, count, &value) && value < count;
}

static bool generic_system_register(enum IntegerForm form, const char *word)
{
    const char *text = word;

    return take_character(&text, 's')
        && take_field(form, &text, SYSTEM_OP0_COUNT)
        && take_character(&text, '_')
        && take_field(form, &text, SYSTEM_OP_COUNT)
        && take_character(&text, '_')
        && take_character(&text, 'c')
        && take_field(form, &text, CONTROL_REGISTERS)
        && take_character(&text, '_')
        && take_character(&text, 'c')
        && take_field(form, &text, CONTROL_REGISTERS)
        && take_character(&text, '_')
        && take_field(form, &text, SYSTEM_OP_COUNT)
        && *text == '\0';
}

static bool control_register(enum IntegerForm form, const char *word)
{
    unsigned value = 0;

    return word[0] == 'c'
        && integer_value(form, word + 1, CONTROL_REGISTERS, &value)
        && value < CONTROL_REGISTERS;
}

static bool system_register(const char *word, const struct WordEntry *entry, bool upper_tail)
{
    char head[STATEMENT_WORD_CAPACITY] = {0};
    const char *underscore = find_char(word, '_');
    const struct WordEntry *head_entry = NULL;

    if (underscore != NULL) {
        copy_leading(head, word, (size_t)(underscore - word));
        head_entry = word_entry(head);
    }
    return scope_system_register(entry, head_entry, underscore, SCOPE_AARCH64_GNU, upper_tail)
        || scope_system_register(entry, head_entry, underscore, SCOPE_AARCH64_APPLE, upper_tail)
        || scope_system_register(entry, head_entry, underscore, SCOPE_AARCH32, upper_tail)
        || (ASM_AARCH64_GNU_KEYWORDS
            && (generic_system_register(DECIMAL_DIGITS, word)
                || control_register(GAS_INTEGER, word)))
        || ((ASM_AARCH64_GNU_KEYWORDS || ASM_AARCH64_APPLE_KEYWORDS)
            && (generic_system_register(CANONICAL_DECIMAL, word)
                || control_register(DECIMAL_DIGITS, word)));
}

static bool finish_register(TSLexer *lexer, const struct WordRole *entry)
{
    if (entry->indexes > 0) {
        take_register_index(lexer, entry->indexes);
    }
    lexer->result_symbol = REGISTER;
    return true;
}

static bool register_fits(const bool *valid, const struct Scanner *scanner)
{
    return ASM_X86_OPERANDS && valid[REGISTER] && (scanner->x86_syntax & X86_NOPREFIX) != 0;
}

static bool intel_word_fits(const bool *valid, const struct Scanner *scanner)
{
    return ASM_X86_OPERANDS
        && (scanner->x86_syntax & X86_INTEL) != 0
        && (valid[INTEL_TYPE_WORD]
            || valid[INTEL_PTR_WORD]
            || valid[INTEL_UNARY_WORD]
            || valid[INTEL_MULTIPLICATIVE_WORD]
            || valid[INTEL_BITWISE_WORD]
            || valid[INTEL_COMPARISON_WORD]
            || valid[STRICT_WORD]
            || valid[ADDRESS_WORD]
            || valid[ABSOLUTE_WORD]
            || valid[WRT_WORD]
            || valid[TO_WORD]
            || valid[DUP_WORD]
            || valid[FLOAT_SPECIAL]
            || valid[FLOAT_OPERATOR_WORD]
            || valid[MEMORY_OPEN_WORD]
            || valid[PREFIX_WORD]);
}

static bool arm_register_fits(const bool *valid)
{
    return ASM_ARM_OPERANDS && valid[ARM_REGISTER];
}

static bool system_register_fits(const bool *valid)
{
    return ASM_ARM_OPERANDS && valid[SYSTEM_REGISTER];
}

static bool arm_word_fits(const bool *valid)
{
    return ASM_ARM_OPERANDS
        && (valid[CONDITION]
            || valid[SHIFT_WORD]
            || valid[EXTEND_WORD]
            || valid[PREDICATE_QUALIFIER]);
}

static bool operand_word_fits(const bool *valid, const struct Scanner *scanner)
{
    return valid[SUFFIX_RELOCATION_NAME]
        || register_fits(valid, scanner)
        || arm_register_fits(valid)
        || system_register_fits(valid)
        || intel_word_fits(valid, scanner)
        || arm_word_fits(valid);
}

static unsigned char letter_case(int32_t codepoint)
{
    if (codepoint >= 'A' && codepoint <= 'Z') {
        return UPPER_CASE;
    }
    return codepoint >= 'a' && codepoint <= 'z' ? LOWER_CASE : 0;
}

static bool at_specifier_follows(TSLexer *lexer)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    unsigned char cases = 0;
    bool stray = false;

    while (word_continues(lexer, is_word_char, &stray, NULL)) {
        cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word, &length);
    }
    return !stray && !continues_label(lexer->lookahead) && is_at_specifier(word_entry(word), cases);
}

static inline bool starts_specified_symbol(int32_t codepoint)
{
    return is_alpha(codepoint) || codepoint == '.' || (ASM_QUESTION_NAMES && codepoint == '?');
}

static bool scan_specified_symbol(TSLexer *lexer)
{
    bool stray = false;

    advance(lexer);
    while (word_continues(lexer, continues_plain_name, &stray, NULL)) {
        advance(lexer);
    }
    if (stray || lexer->lookahead != '@') {
        return false;
    }
    lexer->mark_end(lexer);
    advance(lexer);
    lexer->result_symbol = SPECIFIED_SYMBOL;
    return at_specifier_follows(lexer);
}

static bool scan_register_after_percent(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool stray = false;
    bool named = false;
    const struct WordRole *entry = NULL;

    lexer->mark_end(lexer);
    if (!advance_blanks(lexer, NULL)) {
        return false;
    }
    while (word_continues(lexer, continues_label, &stray, NULL)) {
        take_word_char(lexer, word, &length);
        named = true;
    }
    if (stray) {
        return false;
    }
    entry = x86_register(word, word_entry(word), scanner->x86_syntax);
    if (entry == NULL) {
        lexer->result_symbol = PERCENT_CALL;
        return valid[PERCENT_CALL] && named && lexer->lookahead == '(';
    }
    lexer->mark_end(lexer);
    return valid[REGISTER] && finish_register(lexer, entry);
}

static bool scan_percent_register(TSLexer *lexer, const bool *valid, const struct Scanner *scanner)
{
    advance(lexer);
    return scan_register_after_percent(lexer, valid, scanner);
}

static const struct WordRole *intel_entry(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_OPERAND_WORDS, ANY_SCOPE, cases);
}

static bool ptr_word_follows(TSLexer *lexer)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool stray = false;
    unsigned char cases = 0;
    const struct WordRole *entry = NULL;

    if (!advance_blanks(lexer, NULL)) {
        return false;
    }
    while (word_continues(lexer, continues_label, &stray, NULL)) {
        cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word, &length);
    }
    entry = intel_entry(word_entry(word), cases);
    return !stray && entry != NULL && entry->symbol == INTEL_PTR_WORD;
}

static bool operand_after(TSLexer *lexer)
{
    if (!advance_blanks(lexer, NULL) || at_line_end(lexer)) {
        return false;
    }
    switch (lexer->lookahead) {
        case ';':
        case ',':
        case ']':
        case ')':
        case '}':
            return false;
        default:
            return true;
    }
}

static bool keyword_follows(TSLexer *lexer)
{
    if (!advance_blanks(lexer, NULL) || lexer->lookahead != '=') {
        return false;
    }
    advance(lexer);
    return lexer->lookahead != '=';
}

static bool shift_amount_follows(TSLexer *lexer)
{
    return advance_blanks(lexer, NULL)
        && ((ASM_HASH_IMMEDIATES && lexer->lookahead == '#') || starts_element(lexer->lookahead));
}

enum WordFollow {
    FOLLOW_NOTHING,
    FOLLOW_PTR_WORD,
    FOLLOW_OPERAND,
    FOLLOW_SHIFT_AMOUNT,
    FOLLOW_REGISTER_INDEX,
};

struct OperandWord {
    char text[STATEMENT_WORD_CAPACITY];
    const struct WordEntry *entry;
    unsigned char cases;
    bool upper_tail;
    bool called;
};

struct OperandRole {
    TSSymbol symbol;
    enum WordFollow follow;
    const struct WordRole *entry;
};

static bool read_operand_word(TSLexer *lexer, struct OperandWord *word)
{
    size_t length = 0;
    bool stray = false;
    bool underscore = false;

    while (word_continues(lexer, continues_label, &stray, NULL)) {
        word->upper_tail = word->upper_tail
            || (underscore && lexer->lookahead >= 'A' && lexer->lookahead <= 'Z');
        underscore = underscore || lexer->lookahead == '_';
        word->cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word->text, &length);
    }
    word->entry = word_entry(word->text);
    word->called = lexer->lookahead == '(';
    return !stray;
}

static bool take_role(struct OperandRole *role, TSSymbol symbol, const struct WordRole *entry,
    enum WordFollow follow)
{
    role->symbol = symbol;
    role->follow = follow;
    role->entry = entry;
    return true;
}

static bool intel_role(const bool *valid, const struct Scanner *scanner,
    const struct OperandWord *word, struct OperandRole *role)
{
    const struct WordRole *entry = intel_entry(word->entry, word->cases);

    if (!intel_word_fits(valid, scanner) || entry == NULL || !valid[entry->symbol]) {
        return false;
    }
    if ((entry->flags & WORD_PTR_FOLLOWS) != 0) {
        return take_role(role, entry->symbol, entry, FOLLOW_PTR_WORD);
    }
    return take_role(role, entry->symbol, entry,
        entry->symbol == ABSOLUTE_WORD ? FOLLOW_OPERAND : FOLLOW_NOTHING);
}

static bool arm_role(const bool *valid, const struct OperandWord *word, struct OperandRole *role)
{
    const struct WordRole *shift = NULL;

    if (!arm_word_fits(valid)) {
        return false;
    }
    if (valid[CONDITION] && is_condition(word->entry, word->cases)) {
        return take_role(role, CONDITION, NULL, FOLLOW_NOTHING);
    }
    if (valid[PREDICATE_QUALIFIER] && is_predicate_qualifier(word->entry, word->cases)) {
        return take_role(role, PREDICATE_QUALIFIER, NULL, FOLLOW_NOTHING);
    }
    shift = shift_word(word->entry, word->cases);
    if (shift == NULL || !valid[shift->symbol]) {
        return false;
    }
    return take_role(role, shift->symbol, shift,
        shift->symbol == SHIFT_WORD ? FOLLOW_SHIFT_AMOUNT : FOLLOW_NOTHING);
}

static bool operand_role(const bool *valid, const struct Scanner *scanner,
    const struct OperandWord *word, struct OperandRole *role)
{
    const struct WordRole *entry = NULL;

    if (valid[SUFFIX_RELOCATION_NAME] && is_suffix_relocation(word->entry, word->cases)) {
        return take_role(role, SUFFIX_RELOCATION_NAME, NULL, FOLLOW_NOTHING);
    }
    if (intel_role(valid, scanner, word, role) || arm_role(valid, word, role)) {
        return true;
    }
    if (register_fits(valid, scanner)) {
        entry = x86_register(word->text, word->entry, scanner->x86_syntax);
        if (entry != NULL && (!word->called || entry->indexes > 0)) {
            return take_role(role, REGISTER, entry, FOLLOW_REGISTER_INDEX);
        }
    }
    if (ASM_X86_OPERANDS && valid[PREFIX_WORD] && is_prefix(word->entry, scanner->x86_syntax)) {
        return take_role(role, PREFIX_WORD, NULL, FOLLOW_NOTHING);
    }
    if (word->called) {
        return false;
    }
    if (arm_register_fits(valid) && register_role(word->text, word->entry, ARM_SCOPES) != NULL) {
        return take_role(role, ARM_REGISTER, NULL, FOLLOW_NOTHING);
    }
    if (system_register_fits(valid) && system_register(word->text, word->entry, word->upper_tail)) {
        return take_role(role, SYSTEM_REGISTER, NULL, FOLLOW_NOTHING);
    }
    return false;
}

static bool finish_operand_word(TSLexer *lexer, const struct OperandRole *role)
{
    switch (role->follow) {
        case FOLLOW_PTR_WORD:
            if (!ptr_word_follows(lexer)) {
                return false;
            }
            break;
        case FOLLOW_OPERAND:
            if (!operand_after(lexer)) {
                return false;
            }
            break;
        case FOLLOW_SHIFT_AMOUNT:
            if (!shift_amount_follows(lexer)) {
                return false;
            }
            break;
        case FOLLOW_REGISTER_INDEX:
            return finish_register(lexer, role->entry);
        default:
            break;
    }
    lexer->result_symbol = role->symbol;
    return true;
}

static bool scan_syntax_argument(TSLexer *lexer, const bool *valid)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    unsigned char cases = 0;
    const struct WordRole *entry = NULL;

    while (is_word_char(lexer->lookahead)) {
        cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word, &length);
    }
    entry = word_role(word_entry(word), KIND_SYNTAX_WORDS, ANY_SCOPE, cases);
    return entry != NULL && valid[entry->symbol] && finish_token(lexer, entry->symbol);
}

static void follow_x86_syntax(struct Scanner *scanner, TSSymbol symbol)
{
    switch (symbol) {
        case INTEL_SYNTAX:
            scanner->x86_syntax = X86_INTEL | X86_NOPREFIX;
            break;
        case ATT_SYNTAX:
            scanner->x86_syntax = 0;
            break;
        case SYNTAX_PREFIX:
            scanner->x86_syntax = (unsigned char)(scanner->x86_syntax & ~X86_NOPREFIX);
            break;
        case SYNTAX_NOPREFIX:
            scanner->x86_syntax = (unsigned char)(scanner->x86_syntax | X86_NOPREFIX);
            break;
        default:
            break;
    }
}

static void follow_altmacro(struct Scanner *scanner, TSSymbol symbol)
{
    if (symbol == ALTMACRO || symbol == NOALTMACRO) {
        scanner->altmacro = symbol == ALTMACRO;
    }
}

static bool prefix_ends(const TSLexer *lexer)
{
    const int32_t next = lexer->lookahead;

    return at_line_end(lexer)
        || next == ';'
        || next == '{'
        || next == '#'
        || next == '/'
        || next == '\\'
        || is_alpha(next);
}

static bool ends_inner_block(TSSymbol closer, const bool *valid)
{
    size_t index = 0;

    if (!valid[BLOCK_END] || valid[closer]) {
        return false;
    }
    while (index < sizeof(IMPLICIT_ENDS) / sizeof(IMPLICIT_ENDS[0])) {
        if (IMPLICIT_ENDS[index].closer == closer && valid[IMPLICIT_ENDS[index].ends]) {
            return true;
        }
        index++;
    }
    return false;
}

static bool skip_macro_parentheses(TSLexer *lexer)
{
    return skip_call_parentheses(lexer) && advance_blanks(lexer, NULL);
}

static bool reserved_name(const char *word, const struct WordEntry *entry, unsigned char x86_syntax)
{
    return (ASM_PERCENT_MACROS && word[0] == '%')
        || (ASM_RESERVED_NAMES
            && (register_role(word, entry, X86_SCOPES) != NULL || is_prefix(entry, x86_syntax)))
        || has_flag(statement_word(entry), WORD_RESERVED)
        || has_flag(operand_word(entry), WORD_RESERVED);
}

static const struct WordEntry *read_statement_word(TSLexer *lexer, char *word, bool *upper)
{
    size_t length = 0;
    bool stray = false;

    while (word_continues(lexer, continues_label, &stray, NULL)) {
        *upper = *upper || (lexer->lookahead >= 'A' && lexer->lookahead <= 'Z');
        take_word_char(lexer, word, &length);
    }
    if (stray) {
        word[0] = '\0';
        return NULL;
    }
    return word_entry(word);
}

static bool names_assignment(const struct WordRole *entry, bool upper)
{
    return has_flag(entry, WORD_NAMES_ASSIGNMENT) && alias_case_fits(entry, upper);
}

static bool argument_follows(TSLexer *lexer, const char *word)
{
    return word[0] != '\0' && advance_blanks(lexer, NULL) && lexer->lookahead == ',';
}

static bool labelled_statement_follows(TSLexer *lexer, const struct Scanner *scanner)
{
    char next[STATEMENT_WORD_CAPACITY] = {0};
    bool upper = false;
    const struct WordEntry *entry = read_statement_word(lexer, next, &upper);
    const struct WordRole *following = statement_word(entry);

    if (argument_follows(lexer, next)) {
        return false;
    }
    return has_flag(following, WORD_NAMES_LABEL)
        || names_assignment(following, upper)
        || is_prefix(entry, scanner->x86_syntax)
        || instruction_role(next, entry) != NULL;
}

static bool spaced_glue_follows(TSLexer *lexer)
{
    advance(lexer);
    if (!cross_joins(lexer, NULL) || lexer->lookahead != '+') {
        return false;
    }
    advance(lexer);
    return cross_joins(lexer, NULL) && !is_digit(lexer->lookahead);
}

static bool scan_colon_label(TSLexer *lexer, const bool *valid, const struct Scanner *scanner,
    TSSymbol symbol, const char *word, const struct WordEntry *entry)
{
    char next[STATEMENT_WORD_CAPACITY] = {0};
    bool upper = false;

    if (!label_allowed(valid, symbol) || reserved_name(word, entry, scanner->x86_syntax)) {
        return false;
    }
    if (ASM_NAMED_STATEMENTS) {
        advance(lexer);
        if (advance_blanks(lexer, NULL)
            && names_assignment(statement_word(read_statement_word(lexer, next, &upper)), upper)) {
            return false;
        }
    }
    lexer->result_symbol = symbol;
    return true;
}

static inline bool takes_raw_argument(TSSymbol keyword)
{
    return keyword == SECTION_DIRECTIVE;
}

static bool scan_colon_word(TSLexer *lexer, const bool *valid, const struct Scanner *scanner,
    TSSymbol label, const char *word, const struct WordEntry *entry)
{
    const struct WordRole *keyword = statement_word(entry);

    if (keyword != NULL && takes_raw_argument(keyword->symbol) && valid[keyword->symbol]) {
        lexer->result_symbol = keyword->symbol;
        return true;
    }
    return scan_colon_label(lexer, valid, scanner, label, word, entry);
}

static bool names_macro(TSSymbol symbol, const char *word)
{
    return (symbol == GLOBAL_LABEL_NAME || symbol == LOCAL_LABEL_NAME)
        && word[0] != '\0'
        && (ASM_GNU_SYNTAX || word[0] != '.')
        && word[0] != '$'
        && word[0] != '%';
}

static bool scan_instruction(TSLexer *lexer, const bool *valid, const struct WordRole *entry)
{
    if (valid[entry->symbol]) {
        lexer->result_symbol = entry->symbol;
        return true;
    }
    if (valid[INSTRUCTION_NAME]) {
        lexer->result_symbol = INSTRUCTION_NAME;
        return true;
    }
    return false;
}

static bool scan_named_word(TSLexer *lexer, const bool *valid, TSSymbol symbol, const char *word,
    const struct WordRole *instruction)
{
    if (instruction != NULL) {
        return scan_instruction(lexer, valid, instruction);
    }
    if (!valid[MACRO_NAME] || !names_macro(symbol, word)) {
        return false;
    }
    lexer->result_symbol = MACRO_NAME;
    return true;
}

static bool scan_unlisted_word(TSLexer *lexer, const bool *valid, const struct Scanner *scanner,
    TSSymbol symbol, const char *word, const struct WordEntry *entry)
{
    char next[STATEMENT_WORD_CAPACITY] = {0};
    const struct WordEntry *next_entry = NULL;
    const struct WordRole *following = NULL;
    const struct WordRole *instruction = NULL;
    bool upper = false;

    if (ASM_GNU_SYNTAX && lexer->lookahead == '=') {
        return false;
    }
    instruction = instruction_role(word, entry);
    next_entry = read_statement_word(lexer, next, &upper);
    following = statement_word(next_entry);
    if (ASM_NAMED_STATEMENTS
        && label_allowed(valid, symbol)
        && instruction == NULL
        && !reserved_name(word, entry, scanner->x86_syntax)
        && !argument_follows(lexer, next)
        && (has_flag(following, WORD_NAMES_LABEL)
            || is_prefix(next_entry, scanner->x86_syntax)
            || instruction_role(next, next_entry) != NULL
            || (next[0] == '\0'
                && !names_macro(symbol, word)
                && (at_line_end(lexer) || lexer->lookahead == ';')))) {
        lexer->result_symbol = symbol;
        return true;
    }
    if (names_assignment(following, upper)) {
        return false;
    }
    return scan_named_word(lexer, valid, symbol, word, instruction);
}

static inline bool reads_alone_outside_block(TSSymbol keyword)
{
    return keyword == MACRO_CLOSE
        || keyword == REPEAT_CLOSE
        || keyword == CONDITIONAL_CLOSE
        || keyword == END_DIRECTIVE
        || is_clause(keyword);
}

static bool scan_misplaced_directive(TSLexer *lexer, const bool *valid, TSSymbol keyword)
{
    const TSSymbol form = keyword == ELSEIF ? EXPRESSIONS_DIRECTIVE : NONE_DIRECTIVE;

    if (!valid[form] || !reads_alone_outside_block(keyword)) {
        return false;
    }
    lexer->result_symbol = form;
    return true;
}

static bool scan_keyword(TSLexer *lexer, const bool *valid, TSSymbol keyword)
{
    if (valid[keyword]) {
        lexer->result_symbol = keyword;
        return true;
    }
    if (is_clause(keyword) && valid[CONDITIONAL_CLOSE]) {
        lexer->result_symbol = STRAY;
        return true;
    }
    if (ASM_GNU_SYNTAX) {
        return scan_misplaced_directive(lexer, valid, keyword);
    }
    if ((keyword == STRUC_CLOSE || keyword == ISTRUC_CLOSE) && valid[GENERIC_DIRECTIVE]) {
        lexer->result_symbol = GENERIC_DIRECTIVE;
        return true;
    }
    return false;
}

static inline int32_t glue_escape(void)
{
    return ASM_PERCENT_MACROS ? '%' : '\\';
}

static bool paste_follows(TSLexer *lexer)
{
    if (lexer->lookahead == glue_escape()) {
        return true;
    }
    return advance_blanks(lexer, NULL) && lexer->lookahead == '%' && spaced_glue_follows(lexer);
}

static bool scan_hyphenated(TSLexer *lexer, const bool *valid, TSSymbol symbol, const char *word,
    const struct WordEntry *entry, const struct WordRole *keyword)
{
    char joined[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = strlen(word);
    const struct WordRole *instruction = NULL;

    copy_leading(joined, word, length);
    while (word[0] != '\0' && (lexer->lookahead == '-' || continues_label(lexer->lookahead))) {
        take_word_char(lexer, joined, &length);
    }
    instruction = instruction_role(joined, word_entry(joined));
    if (instruction != NULL) {
        lexer->mark_end(lexer);
        return scan_instruction(lexer, valid, instruction);
    }
    if (keyword != NULL) {
        return scan_keyword(lexer, valid, keyword->symbol);
    }
    return scan_named_word(lexer, valid, symbol, word, instruction_role(word, entry));
}

static bool starts_item(int32_t codepoint, const struct Scanner *scanner)
{
    if (ASM_X86_OPERANDS && (scanner->x86_syntax & X86_INTEL) != 0) {
        return starts_intel_expression(codepoint);
    }
    return starts_operand(codepoint) || (ASM_X86_OPERANDS && ASM_GNU_SYNTAX && codepoint == '%');
}

enum Follower {
    FOLLOWER_END,
    FOLLOWER_ITEM,
    FOLLOWER_OTHER,
};

static inline bool is_follower_mark(int32_t codepoint)
{
    return (ASM_GNU_SYNTAX && (codepoint == '#' || codepoint == '/'))
        || (ASM_PERCENT_SEPARATOR && codepoint == '%');
}

static enum Follower follower_after_mark(const TSLexer *lexer, const struct Scanner *scanner,
    int32_t mark)
{
    if (mark == '#') {
        return hash_starts_immediate(lexer->lookahead) ? FOLLOWER_ITEM : FOLLOWER_END;
    }
    if (mark == '%' && lexer->lookahead != '%') {
        return starts_item('%', scanner) ? FOLLOWER_ITEM : FOLLOWER_OTHER;
    }
    return lexer->lookahead == mark ? FOLLOWER_END : FOLLOWER_OTHER;
}

static enum Follower what_follows(TSLexer *lexer, const struct Scanner *scanner)
{
    int32_t mark = 0;

    while (advance_blanks(lexer, NULL)) {
        if (lexer->lookahead == ';'
            || (ASM_AT_COMMENTS && lexer->lookahead == '@')
            || at_line_end(lexer)) {
            return FOLLOWER_END;
        }
        if (!is_follower_mark(lexer->lookahead)) {
            return starts_item(lexer->lookahead, scanner) ? FOLLOWER_ITEM : FOLLOWER_OTHER;
        }
        mark = lexer->lookahead;
        advance(lexer);
        if (mark != '/' || lexer->lookahead != '*') {
            return follower_after_mark(lexer, scanner, mark);
        }
        skip_block_comment(lexer);
    }
    return starts_item(lexer->lookahead, scanner) ? FOLLOWER_ITEM : FOLLOWER_OTHER;
}

static bool scan_parenthesized_word(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, TSSymbol symbol, const char *word, const struct WordEntry *entry,
    const struct WordRole *keyword, bool attached)
{
    const struct WordRole *instruction = instruction_role(word, entry);
    const bool closed = skip_macro_parentheses(lexer);

    if (closed && lexer->lookahead == ':') {
        lexer->result_symbol = MACRO_LABEL_NAME;
        return true;
    }
    if (keyword == NULL
        && attached
        && instruction != NULL
        && valid[MACRO_NAME]
        && (!closed || what_follows(lexer, scanner) == FOLLOWER_END)) {
        lexer->result_symbol = MACRO_NAME;
        return true;
    }
    if (ASM_NAMED_STATEMENTS && closed && labelled_statement_follows(lexer, scanner)) {
        lexer->result_symbol = MACRO_LABEL_NAME;
        return true;
    }
    if (keyword != NULL) {
        return scan_keyword(lexer, valid, keyword->symbol);
    }
    return scan_named_word(lexer, valid, symbol, word, instruction);
}

static bool scan_word_role(TSLexer *lexer, const bool *valid, const struct Scanner *scanner,
    TSSymbol symbol, const char *word)
{
    const struct WordEntry *entry = word_entry(word);
    const struct WordRole *keyword = statement_word(entry);
    bool stray = false;
    bool glued = false;
    bool attached = false;

    if (keyword != NULL && ends_inner_block(keyword->symbol, valid)) {
        if (advance_blanks(lexer, NULL) && lexer->lookahead == ':') {
            return false;
        }
        lexer->result_symbol = BLOCK_END;
        return true;
    }
    lexer->mark_end(lexer);
    if (lexer->lookahead == '-') {
        return scan_hyphenated(lexer, valid, symbol, word, entry, keyword);
    }
    glued = lexer->lookahead == glue_escape();
    attached = lexer->lookahead == '(';
    stray = !advance_blanks(lexer, NULL);
    if (!stray && lexer->lookahead == '(' && valid[MACRO_LABEL_NAME]) {
        return scan_parenthesized_word(lexer, valid, scanner, symbol, word, entry, keyword,
            attached);
    }
    if (ASM_PERCENT_MACROS
        && !stray
        && keyword == NULL
        && lexer->lookahead == '%'
        && spaced_glue_follows(lexer)) {
        return false;
    }
    if (!stray && lexer->lookahead == ':') {
        return scan_colon_word(lexer, valid, scanner, symbol, word, entry);
    }
    if (valid[PREFIX_WORD]
        && is_prefix(entry, scanner->x86_syntax)
        && (stray || prefix_ends(lexer))) {
        lexer->result_symbol = PREFIX_WORD;
        return true;
    }
    if (keyword != NULL) {
        return scan_keyword(lexer, valid, keyword->symbol);
    }
    return !stray && !glued && scan_unlisted_word(lexer, valid, scanner, symbol, word, entry);
}

static bool scan_statement_word(TSLexer *lexer, const bool *valid, const struct Scanner *scanner)
{
    TSSymbol symbol = GLOBAL_LABEL_NAME;
    char word[STATEMENT_WORD_CAPACITY] = {0};
    struct NumberRead read;
    struct NumberRead *number = NULL;
    bool covered = false;

    lexer->mark_end(lexer);
    number = number_tracking(&read, lexer->lookahead, valid);
    if (!read_label_word(lexer, valid, &symbol, word, number, continues_label_name)) {
        return number_after_word(lexer, number);
    }
    if (number != NULL
        && number->synced
        && (lexer->lookahead == '\\' || number_accepts(number, lexer->lookahead))) {
        return number_rest(lexer, number);
    }
    covered = number_covers(number);
    if (scan_word_role(lexer, valid, scanner, symbol, word)) {
        return true;
    }
    return covered && number_finish(lexer, number);
}

static bool scan_relocation_specifier(TSLexer *lexer)
{
    while (is_word_char(lexer->lookahead)) {
        advance(lexer);
    }
    return finish_token(lexer, RELOCATION_SPECIFIER);
}

static inline bool glued_escape_fits(const bool *valid)
{
    return valid[GLUED_ARGUMENT]
        || valid[GLUED_SEPARATOR]
        || valid[GLUED_MARK]
        || valid[GLUED_LITERAL];
}

static bool glue_fits(const TSLexer *lexer, const bool *valid)
{
    if (lexer->lookahead == glue_escape()) {
        return glued_escape_fits(valid);
    }
    return valid[GLUED_TEXT] && continues_label(lexer->lookahead);
}

static bool read_argument_tail(TSLexer *lexer)
{
    bool stray = false;

    if (lexer->lookahead == '-' || lexer->lookahead == '+') {
        advance(lexer);
    } else if (lexer->lookahead == '*') {
        advance(lexer);
        if (!cross_joins(lexer, NULL) || lexer->lookahead != '?') {
            return false;
        }
    }
    if (!cross_joins(lexer, NULL)) {
        return false;
    }
    if (lexer->lookahead == '?') {
        advance(lexer);
        if (!cross_joins(lexer, NULL)) {
            return false;
        }
        if (lexer->lookahead == '?') {
            advance(lexer);
        }
        return true;
    }
    if (!is_digit(lexer->lookahead)) {
        return false;
    }
    while (word_continues(lexer, is_digit, &stray, NULL)) {
        advance(lexer);
    }
    return !stray;
}

static TSSymbol read_macro_token(TSLexer *lexer);

static TSSymbol glued_variant(TSSymbol symbol)
{
    switch (symbol) {
        case MACRO_LOCAL:
            return GLUED_LOCAL;
        case CONTEXT_LOCAL:
            return GLUED_CONTEXT;
        case MACRO_EXPANSION:
            return GLUED_EXPANSION;
        default:
            return STRAY;
    }
}

static bool read_percent_glue(TSLexer *lexer, const bool *valid, TSSymbol *symbol)
{
    int32_t next = 0;

    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return false;
    }
    next = lexer->lookahead;
    if (next == '+') {
        advance(lexer);
        if (!cross_joins(lexer, NULL)) {
            return false;
        }
        if (!is_digit(lexer->lookahead)) {
            *symbol = GLUED_SEPARATOR;
            return valid[GLUED_SEPARATOR];
        }
    } else if (next == '%' || next == '$' || next == '{' || next == '[' || next == '!') {
        *symbol = glued_variant(read_macro_token(lexer));
        return *symbol != STRAY && valid[*symbol];
    } else if (!is_digit(next) && next != '?' && next != '-' && next != '*') {
        *symbol = REMAINDER;
        return valid[REMAINDER];
    }
    *symbol = GLUED_ARGUMENT;
    return valid[GLUED_ARGUMENT] && read_argument_tail(lexer);
}

static bool read_glued_escape(TSLexer *lexer, const bool *valid, TSSymbol *symbol)
{
    if (ASM_PERCENT_MACROS) {
        return read_percent_glue(lexer, valid, symbol);
    }
    advance(lexer);
    if (lexer->lookahead == '(') {
        advance(lexer);
        *symbol = lexer->lookahead == ')' ? GLUED_SEPARATOR : GLUED_LITERAL;
        while (lexer->lookahead != ')' && !at_line_end(lexer)) {
            advance(lexer);
        }
        if (lexer->lookahead != ')' || !valid[*symbol]) {
            return false;
        }
        advance(lexer);
        return true;
    }
    if (lexer->lookahead == '@' || lexer->lookahead == '+') {
        *symbol = GLUED_MARK;
        advance(lexer);
        return valid[GLUED_MARK];
    }
    *symbol = GLUED_ARGUMENT;
    if (!valid[GLUED_ARGUMENT] || !argument_name_follows(lexer)) {
        return false;
    }
    while (is_word_char(lexer->lookahead)) {
        advance(lexer);
    }
    return true;
}

static bool scan_glued(TSLexer *lexer, const bool *valid, bool closing)
{
    TSSymbol symbol = GLUED_ARGUMENT;
    bool stray = false;
    struct NumberRead read;
    struct NumberRead *number = NULL;

    if (lexer->lookahead != glue_escape()) {
        number = number_tracking(&read, lexer->lookahead, valid);
        while (word_continues(lexer, continues_label, &stray, number)) {
            number_advance(lexer, number);
        }
        return stray ? number_after_word(lexer, number) : finish_token(lexer, GLUED_TEXT);
    }
    lexer->mark_end(lexer);
    if (read_glued_escape(lexer, valid, &symbol)) {
        return finish_token(lexer, symbol);
    }
    if (closing) {
        return close_construct(lexer, valid);
    }
    return false;
}

static bool take_darwin_argument(TSLexer *lexer)
{
    if (!is_digit(lexer->lookahead) && lexer->lookahead != 'n') {
        return false;
    }
    advance(lexer);
    return finish_token(lexer, DARWIN_ARGUMENT);
}

static bool scan_darwin_argument(TSLexer *lexer, const bool *valid, bool closing)
{
    lexer->mark_end(lexer);
    advance(lexer);
    if (take_darwin_argument(lexer)) {
        return true;
    }
    if (closing) {
        return close_construct(lexer, valid);
    }
    return false;
}

enum ParenthesisContent {
    CONTENT_OTHER,
    CONTENT_MEMORY,
    CONTENT_NAMES,
    CONTENT_SUFFIX,
};

static bool memory_name_ends(TSLexer *lexer)
{
    if (!advance_blanks(lexer, NULL)) {
        return false;
    }
    if (lexer->lookahead == ')') {
        advance(lexer);
        return advance_blanks(lexer, NULL)
            && lexer->lookahead != '('
            && lexer->lookahead != '%'
            && !starts_operator(lexer->lookahead);
    }
    return lexer->lookahead == ',' || at_line_end(lexer);
}

static bool memory_word_ends(TSLexer *lexer)
{
    while (is_word_char(lexer->lookahead)) {
        advance(lexer);
    }
    return memory_name_ends(lexer);
}

static bool memory_argument_follows(TSLexer *lexer)
{
    advance(lexer);
    return argument_name_follows(lexer) && memory_word_ends(lexer);
}

static bool memory_index_follows(TSLexer *lexer)
{
    advance(lexer);
    if (!advance_blanks(lexer, NULL)) {
        return false;
    }
    if (lexer->lookahead == '%' || is_digit(lexer->lookahead)) {
        return true;
    }
    if (lexer->lookahead == '\\') {
        return memory_argument_follows(lexer);
    }
    return is_alpha(lexer->lookahead) && memory_word_ends(lexer);
}

static enum ParenthesisContent parenthesis_content(TSLexer *lexer, unsigned char x86_syntax)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    unsigned char cases = 0;
    const bool att = ASM_X86_OPERANDS && (x86_syntax & X86_INTEL) == 0;
    const bool suffix = ASM_SUFFIX_RELOCATIONS && !is_blank(lexer->lookahead);
    const bool bare_register = att && (x86_syntax & X86_NOPREFIX) != 0;
    const struct WordEntry *entry = NULL;

    if (!advance_blanks(lexer, NULL)) {
        return CONTENT_OTHER;
    }
    if (att && lexer->lookahead == '%') {
        return CONTENT_MEMORY;
    }
    if (att && lexer->lookahead == ',') {
        return memory_index_follows(lexer) ? CONTENT_MEMORY : CONTENT_OTHER;
    }
    if (att && lexer->lookahead == '\\') {
        return memory_argument_follows(lexer) ? CONTENT_NAMES : CONTENT_OTHER;
    }
    if ((!suffix && !att) || !is_alpha(lexer->lookahead)) {
        return CONTENT_OTHER;
    }
    while (is_word_char(lexer->lookahead)) {
        cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word, &length);
    }
    entry = word_entry(word);
    if (suffix && is_suffix_relocation(entry, cases)) {
        return CONTENT_SUFFIX;
    }
    if (bare_register && x86_register(word, entry, x86_syntax) != NULL) {
        return CONTENT_MEMORY;
    }
    return att && memory_name_ends(lexer) ? CONTENT_NAMES : CONTENT_OTHER;
}

static enum ScanDecision scan_parenthesis(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, bool split)
{
    enum ParenthesisContent content = CONTENT_OTHER;

    lexer->mark_end(lexer);
    advance(lexer);
    content = parenthesis_content(lexer, scanner->x86_syntax);
    if (valid[MEMORY_ADDRESS]
        && (content == CONTENT_MEMORY || (content == CONTENT_NAMES && !valid[CALL_ARGUMENTS]))) {
        lexer->result_symbol = MEMORY_ADDRESS;
        return SCAN_FOUND;
    }
    if (valid[RELOCATION_SUFFIX] && content == CONTENT_SUFFIX) {
        lexer->result_symbol = RELOCATION_SUFFIX;
        return SCAN_FOUND;
    }
    if (split && !(ASM_PERCENT_MACROS && valid[CALL_ARGUMENTS])) {
        lexer->result_symbol = BLANK;
        return content == CONTENT_OTHER || content == CONTENT_NAMES ? SCAN_FOUND : SCAN_NOT_FOUND;
    }
    if (valid[CALL_ARGUMENTS] || valid[RELOCATION_SUFFIX]) {
        lexer->result_symbol = valid[CALL_ARGUMENTS] ? CALL_ARGUMENTS : RELOCATION_SUFFIX;
        return SCAN_FOUND;
    }
    return SCAN_NOT_FOUND;
}

static enum ScanDecision scan_gap_parenthesis(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, TSSymbol gap)
{
    enum ParenthesisContent content = CONTENT_OTHER;

    lexer->mark_end(lexer);
    advance(lexer);
    content = parenthesis_content(lexer, scanner->x86_syntax);
    if (content == CONTENT_SUFFIX && valid[RELOCATION_SUFFIX]) {
        lexer->result_symbol = RELOCATION_SUFFIX;
        return SCAN_FOUND;
    }
    lexer->result_symbol = content == CONTENT_MEMORY || !valid[CALL_ARGUMENTS] ? gap
                                                                               : CALL_ARGUMENTS;
    return SCAN_FOUND;
}

static bool operands_follow(const TSLexer *lexer, const bool *valid, const struct Scanner *scanner)
{
    if (!ASM_X86_OPERANDS
        || !valid[INTEL_OPERANDS]
        || (scanner->x86_syntax & X86_INTEL) == 0
        || at_line_end(lexer)) {
        return false;
    }
    return !scanner_dispatches(lexer->lookahead)
        && lexer->lookahead != '='
        && lexer->lookahead != ':';
}

enum BracedBody {
    BRACED_NONE,
    BRACED_WORD,
    BRACED_MACRO,
};

static enum BracedBody braced_body(TSLexer *lexer, TSSymbol symbol, bool mark_open);

static TSSymbol nasm_label_symbol(const char *word)
{
    const size_t start = word[0] == '%' ? 1U : 0U;
    size_t dollars = 0;

    while (word[start + dollars] == '$') {
        dollars++;
    }
    return dollars <= 1 && word[start + dollars] == '.' ? LOCAL_LABEL_NAME : GLOBAL_LABEL_NAME;
}

static bool scan_operands(TSLexer *lexer, const bool *valid, const struct Scanner *scanner)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    const struct WordEntry *word_found = NULL;
    const struct WordRole *entry = NULL;
    const struct WordRole *instruction = NULL;
    TSSymbol symbol = INTEL_OPERANDS;
    bool upper = false;

    lexer->mark_end(lexer);
    lexer->result_symbol = INTEL_OPERANDS;
    if (!ASM_NAMED_STATEMENTS) {
        return true;
    }
    if (lexer->lookahead == '{' && valid[PSEUDO_PREFIX]) {
        if (braced_body(lexer, PSEUDO_PREFIX, false) == BRACED_WORD) {
            return finish_token(lexer, PSEUDO_PREFIX);
        }
        return true;
    }
    if (lexer->lookahead == '%' && valid[GLUED_SEPARATOR]) {
        return !spaced_glue_follows(lexer) || finish_token(lexer, GLUED_SEPARATOR);
    }
    word_found = read_statement_word(lexer, word, &upper);
    entry = statement_word(word_found);
    instruction = instruction_role(word, word_found);
    if ((has_flag(entry, WORD_NAMES_ASSIGNMENT) || has_flag(entry, WORD_NAMES_LABEL))
        && valid[entry->symbol]) {
        symbol = entry->symbol;
    } else if (valid[PREFIX_WORD] && is_prefix(word_found, scanner->x86_syntax)) {
        symbol = PREFIX_WORD;
    } else if (instruction != NULL
        && lexer->lookahead != glue_escape()
        && (valid[instruction->symbol] || valid[INSTRUCTION_NAME])) {
        symbol = valid[instruction->symbol] ? instruction->symbol : INSTRUCTION_NAME;
    } else {
        return true;
    }
    lexer->mark_end(lexer);
    if (advance_blanks(lexer, NULL) && lexer->lookahead == ':') {
        return scan_colon_word(lexer, valid, scanner, nasm_label_symbol(word), word, word_found);
    }
    lexer->result_symbol = symbol;
    return true;
}

static void read_balanced(TSLexer *lexer, int32_t open)
{
    const int32_t close = open == '{' ? '}' : ']';
    uint32_t depth = 0;

    while (!at_line_end(lexer)) {
        if (lexer->lookahead == open) {
            depth++;
        } else if (lexer->lookahead == close) {
            depth--;
            if (depth == 0) {
                advance(lexer);
                return;
            }
        }
        advance_text(lexer);
    }
}

static TSSymbol read_local_token(TSLexer *lexer, int32_t sigil)
{
    bool stray = false;

    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return STRAY;
    }
    while (sigil == '$' && lexer->lookahead == '$') {
        advance(lexer);
        if (!cross_joins(lexer, NULL)) {
            return STRAY;
        }
    }
    if (!continues_label(lexer->lookahead)) {
        return STRAY;
    }
    while (word_continues(lexer, continues_label, &stray, NULL)) {
        advance(lexer);
    }
    if (stray) {
        return STRAY;
    }
    return sigil == '%' ? MACRO_LOCAL : CONTEXT_LOCAL;
}

static TSSymbol read_expansion(TSLexer *lexer, int32_t next)
{
    bool stray = false;

    if (next != '!') {
        read_balanced(lexer, next);
        return MACRO_EXPANSION;
    }
    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return STRAY;
    }
    if (is_quote(lexer->lookahead)) {
        consume_quoted(lexer);
    }
    while (word_continues(lexer, continues_label, &stray, NULL)) {
        advance(lexer);
    }
    return stray ? STRAY : MACRO_EXPANSION;
}

static TSSymbol read_prefixed_argument(TSLexer *lexer, int32_t next)
{
    lexer->mark_end(lexer);
    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return STRAY;
    }
    if (next == '*') {
        return lexer->lookahead == '?' && read_argument_tail(lexer) ? ARGUMENT_REFERENCE
                                                                    : REMAINDER;
    }
    if (!is_digit(lexer->lookahead)) {
        return next == '+' ? GLUED_SEPARATOR : REMAINDER;
    }
    return read_argument_tail(lexer) ? ARGUMENT_REFERENCE : REMAINDER;
}

static TSSymbol read_macro_token(TSLexer *lexer)
{
    const int32_t next = lexer->lookahead;

    if (next == '%' || next == '$') {
        return read_local_token(lexer, next);
    }
    if (next == '{' || next == '[' || next == '!') {
        return read_expansion(lexer, next);
    }
    if (next == '+' || next == '-' || next == '*') {
        return read_prefixed_argument(lexer, next);
    }
    return read_argument_tail(lexer) ? ARGUMENT_REFERENCE : REMAINDER;
}

static enum ScanDecision scan_macro_token(TSLexer *lexer, const bool *valid, uint32_t blanks)
{
    const int32_t next = lexer->lookahead;
    const bool marked = next == '+' || next == '-' || next == '*';
    const bool gap = !marked && valid[OPERAND_GAP] && blanks > 0;
    const TSSymbol symbol = read_macro_token(lexer);

    if (symbol == STRAY) {
        return at_line_end(lexer) && closable(valid) ? decided(close_construct(lexer, valid))
                                                     : SCAN_NOT_FOUND;
    }
    if (symbol == REMAINDER && valid[REMAINDER]) {
        lexer->result_symbol = REMAINDER;
        return marked ? SCAN_FOUND : decided(finish_token(lexer, REMAINDER));
    }
    if (symbol != REMAINDER && valid[symbol]) {
        return decided(finish_token(lexer, symbol));
    }
    if (symbol != REMAINDER && gap) {
        lexer->result_symbol = OPERAND_GAP;
        return SCAN_FOUND;
    }
    return decided(!marked && closable(valid) && close_construct(lexer, valid));
}

static enum ScanDecision scan_percent_word(TSLexer *lexer, const bool *valid)
{
    bool stray = false;

    if (valid[REMAINDER]) {
        return decided(finish_token(lexer, REMAINDER));
    }
    if ((!valid[MACRO_EXPANSION] && !valid[PREPROC_FUNCTION]) || valid[INSTRUCTION_NAME]) {
        return decided(closable(valid) && close_construct(lexer, valid));
    }
    while (word_continues(lexer, continues_label, &stray, NULL)) {
        advance(lexer);
    }
    if (stray) {
        return SCAN_NOT_FOUND;
    }
    lexer->mark_end(lexer);
    if (valid[PREPROC_FUNCTION] && advance_blanks(lexer, NULL) && lexer->lookahead == '(') {
        lexer->result_symbol = PREPROC_FUNCTION;
        return SCAN_FOUND;
    }
    if (!valid[MACRO_EXPANSION]) {
        return SCAN_NOT_FOUND;
    }
    lexer->result_symbol = MACRO_EXPANSION;
    return SCAN_FOUND;
}

static enum ScanDecision scan_percent(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, const struct Gap *gap)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool joined = false;
    bool line_start = false;
    bool stray = false;
    bool spaced = false;

    lexer->mark_end(lexer);
    if (!ASM_PERCENT_MACROS) {
        advance(lexer);
        return decided(valid[REMAINDER] && finish_token(lexer, REMAINDER));
    }
    take_word_char(lexer, word, &length);
    if (ASM_WORD_JOINS && lexer->lookahead == '\\') {
        joined = true;
        line_start = starts_line(lexer, gap, 1);
        if (!cross_joins(lexer, NULL)) {
            return SCAN_NOT_FOUND;
        }
    }
    if (valid[LIST_OPEN] && (lexer->lookahead == '(' || is_blank(lexer->lookahead))) {
        spaced = is_blank(lexer->lookahead);
        if (advance_blanks(lexer, NULL) && lexer->lookahead == '(') {
            advance(lexer);
            return decided(finish_token(lexer, LIST_OPEN));
        }
        if (spaced) {
            return decided(closable(valid) && close_construct(lexer, valid));
        }
    }
    if (!is_alpha(lexer->lookahead)) {
        return scan_macro_token(lexer, valid, gap->blanks);
    }
    if (!joined) {
        line_start = starts_line(lexer, gap, 1);
    }
    if (!statement_keyword_fits(valid) || !line_start) {
        return scan_percent_word(lexer, valid);
    }
    while (word_continues(lexer, continues_label, &stray, NULL)) {
        take_word_char(lexer, word, &length);
    }
    if (stray) {
        return SCAN_NOT_FOUND;
    }
    return decided(scan_word_role(lexer, valid, scanner, GLOBAL_LABEL_NAME, word));
}

static enum ScanDecision scan_relocation_name(TSLexer *lexer, const bool *valid)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    const int32_t first = lexer->lookahead;

    unsigned char cases = 0;

    lexer->mark_end(lexer);
    while (is_word_char(lexer->lookahead)) {
        cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word, &length);
    }
    if (is_relocation_name(word_entry(word), cases)) {
        return decided(finish_token(lexer, RELOCATION_NAME));
    }
    return decided(closable(valid) && closes_before(first, valid) && close_construct(lexer, valid));
}

static const struct WordRole *decorator_entry(const struct WordEntry *entry, unsigned char cases)
{
    return word_role(entry, KIND_DECORATORS, ANY_SCOPE, cases);
}

static bool is_mask_register(const char *word, const struct WordEntry *entry)
{
    return has_flag(register_role(word, entry, X86_SCOPES), REGISTER_MASK);
}

static bool read_decorator_word(TSLexer *lexer, bool (*continues)(int32_t), char *word,
    unsigned char *cases)
{
    size_t length = 0;
    bool stray = false;

    while (word_continues(lexer, continues, &stray, NULL)) {
        *cases |= letter_case(lexer->lookahead);
        take_word_char(lexer, word, &length);
    }
    return !stray && length > 0 && word[0] != '\0';
}

static bool names_symbol(const char *word)
{
    size_t index = 1;

    if (!starts_symbol(word[0])) {
        return false;
    }
    while (word[index] != '\0') {
        if (!continues_label(word[index])) {
            return false;
        }
        index++;
    }
    return true;
}

static enum BracedBody unlisted_body(const char *word, const struct WordEntry *found)
{
    if (!names_symbol(word)
        || word_role(found, KIND_DECORATORS, ANY_SCOPE, ANY_CASE) != NULL
        || register_role(word, found, X86_SCOPES) != NULL) {
        return BRACED_NONE;
    }
    return BRACED_MACRO;
}

static enum BracedBody word_body(bool listed)
{
    return listed ? BRACED_WORD : BRACED_NONE;
}

static enum BracedBody folded_decorator_body(TSLexer *lexer)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    unsigned char cases = 0;
    const struct WordEntry *found = NULL;
    const struct WordRole *entry = NULL;

    if (!read_decorator_word(lexer, continues_decorator, word, &cases)) {
        return BRACED_NONE;
    }
    found = word_entry(word);
    entry = decorator_entry(found, cases);
    if (has_flag(entry, DECORATOR_FLAGS)) {
        return word_body(default_flags_follow(lexer));
    }
    if ((entry != NULL && !has_flag(entry, DECORATOR_DASHED)) || is_mask_register(word, found)) {
        return BRACED_WORD;
    }
    return entry == NULL ? unlisted_body(word, found) : BRACED_NONE;
}

static bool joined_decorator_fits(const char *head, const char *tail, unsigned char cases)
{
    char joined[STATEMENT_WORD_CAPACITY] = {0};
    const size_t head_length = strlen(head);
    const size_t tail_length = strlen(tail);

    if (head_length + 1 + tail_length >= STATEMENT_WORD_CAPACITY) {
        return false;
    }
    copy_leading(joined, head, head_length);
    joined[head_length] = '-';
    copy_leading(joined + head_length + 1, tail, tail_length);
    return decorator_entry(word_entry(joined), cases) != NULL;
}

static enum BracedBody decorator_body(TSLexer *lexer)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    char tail[STATEMENT_WORD_CAPACITY] = {0};
    unsigned char cases = 0;
    unsigned char tail_cases = 0;
    bool spaced = false;
    const struct WordEntry *found = NULL;
    const struct WordRole *entry = NULL;

    if (ASM_FOLDED_DECORATORS) {
        return folded_decorator_body(lexer);
    }
    if (lexer->lookahead == '%') {
        advance(lexer);
        return word_body(advance_blanks(lexer, NULL)
            && read_decorator_word(lexer, is_alnum, word, &cases)
            && is_mask_register(word, word_entry(word)));
    }
    if (!read_decorator_word(lexer, is_alnum, word, &cases)) {
        return BRACED_NONE;
    }
    found = word_entry(word);
    if (is_mask_register(word, found)) {
        return BRACED_WORD;
    }
    entry = decorator_entry(found, cases);
    if (has_flag(entry, DECORATOR_FLAGS)) {
        return word_body(default_flags_follow(lexer));
    }
    spaced = is_blank(lexer->lookahead);
    if (!advance_blanks(lexer, NULL)) {
        return BRACED_NONE;
    }
    if (lexer->lookahead != '-') {
        if (entry == NULL) {
            return unlisted_body(word, found);
        }
        return word_body(!has_flag(entry, DECORATOR_DASHED));
    }
    advance(lexer);
    spaced = spaced || is_blank(lexer->lookahead);
    if (!advance_blanks(lexer, NULL) || !read_decorator_word(lexer, is_alnum, tail, &tail_cases)) {
        return BRACED_NONE;
    }
    return word_body(has_flag(entry, DECORATOR_DASHED)
        || (!spaced && joined_decorator_fits(word, tail, cases | tail_cases)));
}

static bool macro_token_body_follows(TSLexer *lexer)
{
    advance(lexer);
    if (ASM_PERCENT_MACROS && (lexer->lookahead == '%' || lexer->lookahead == '$')) {
        advance(lexer);
    }
    if (!is_word_char(lexer->lookahead)) {
        return false;
    }
    while (is_word_char(lexer->lookahead)) {
        advance(lexer);
    }
    return true;
}

static enum BracedBody braced_body(TSLexer *lexer, TSSymbol symbol, bool mark_open)
{
    enum BracedBody body = BRACED_NONE;

    advance(lexer);
    if (mark_open) {
        lexer->mark_end(lexer);
    }
    if (!advance_blanks(lexer, NULL)) {
        return BRACED_NONE;
    }
    if (symbol == PSEUDO_PREFIX) {
        body = word_body(pseudo_prefix_follows(lexer));
    } else if (lexer->lookahead == glue_escape()) {
        body = macro_token_body_follows(lexer) ? BRACED_MACRO : BRACED_NONE;
    } else {
        body = decorator_body(lexer);
    }
    if (body == BRACED_NONE || !advance_blanks(lexer, NULL) || lexer->lookahead != '}') {
        return BRACED_NONE;
    }
    advance(lexer);
    return body;
}

static enum ScanDecision scan_braced(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, uint32_t blanks)
{
    const TSSymbol symbol = valid[PSEUDO_PREFIX] ? PSEUDO_PREFIX : DECORATOR;
    TSSymbol gap = BLANK;
    const bool blank = (ASM_PERCENT_MACROS && valid[BLANK])
        || (blanks > 0 && blank_fits('{', valid, &gap) && starts_item('{', scanner));
    const bool open = valid[BRACE_OPEN] && !blank;
    enum BracedBody body = BRACED_NONE;

    lexer->mark_end(lexer);
    if (valid[DECORATOR] || valid[PSEUDO_PREFIX]) {
        body = braced_body(lexer, symbol, open);
    }
    if (body == BRACED_WORD) {
        return decided(finish_token(lexer, symbol));
    }
    if (body == BRACED_MACRO && valid[DECORATOR_OPEN] && !open && !(blank && blanks > 0)) {
        lexer->result_symbol = DECORATOR_OPEN;
        return SCAN_FOUND;
    }
    if (blank || open) {
        if (open && !valid[DECORATOR] && !valid[PSEUDO_PREFIX]) {
            advance(lexer);
            lexer->mark_end(lexer);
        }
        lexer->result_symbol = blank ? gap : BRACE_OPEN;
        return SCAN_FOUND;
    }
    return decided(closable(valid) && closes_before('{', valid) && close_construct(lexer, valid));
}

static bool colon_fits(const bool *valid)
{
    return (ASM_COLON_TYPE_MARK && valid[TYPE_MARK])
        || valid[BRACKET_COLON]
        || any_valid(valid, PLAIN_COLONS, sizeof(PLAIN_COLONS) / sizeof(PLAIN_COLONS[0]));
}

static enum ScanDecision scan_type_colon(TSLexer *lexer, uint32_t blanks)
{
    if (blanks > 0) {
        return SCAN_NOT_FOUND;
    }
    lexer->mark_end(lexer);
    lexer->result_symbol = TYPE_MARK;
    return decided(advance_blanks(lexer, NULL)
        && (is_alpha(lexer->lookahead) || is_digit(lexer->lookahead) || lexer->lookahead == '('));
}

static enum ScanDecision scan_bracket_colon(TSLexer *lexer, const bool *valid)
{
    lexer->mark_end(lexer);
    if (ASM_RELOCATION_OPERATORS && valid[MISSING_ELEMENT]) {
        if (!advance_blanks(lexer, NULL) || !is_digit(lexer->lookahead)) {
            return SCAN_NOT_FOUND;
        }
    }
    lexer->result_symbol = BRACKET_COLON;
    return SCAN_FOUND;
}

static enum ScanDecision scan_colon(TSLexer *lexer, const bool *valid, uint32_t blanks)
{
    TSSymbol symbol = BRACKET_COLON;

    lexer->mark_end(lexer);
    advance(lexer);
    if (ASM_COLON_TYPE_MARK && valid[TYPE_MARK]) {
        return scan_type_colon(lexer, blanks);
    }
    if (first_valid(valid, PLAIN_COLONS, sizeof(PLAIN_COLONS) / sizeof(PLAIN_COLONS[0]), &symbol)) {
        return decided(finish_token(lexer, symbol));
    }
    return scan_bracket_colon(lexer, valid);
}

static enum ScanDecision unread_word(TSLexer *lexer, const bool *valid, int32_t first,
    uint32_t blanks)
{
    TSSymbol symbol = BLANK;

    if (blanks > 0 && blank_fits(first, valid, &symbol)) {
        lexer->result_symbol = symbol;
        return SCAN_FOUND;
    }
    if (blanks > 0 && valid[OPERAND_GAP]) {
        lexer->result_symbol = OPERAND_GAP;
        return SCAN_FOUND;
    }
    return decided(closable(valid) && closes_before(first, valid) && close_construct(lexer, valid));
}

static enum ScanDecision scan_word_label(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, TSSymbol symbol, const struct OperandWord *word)
{
    struct OperandRole role = {0, FOLLOW_NOTHING, NULL};

    lexer->mark_end(lexer);
    if (advance_blanks(lexer, NULL)
        && lexer->lookahead == ':'
        && scan_colon_label(lexer, valid, scanner, symbol, word->text, word->entry)) {
        return SCAN_FOUND;
    }
    if (operand_role(valid, scanner, word, &role)) {
        return decided(finish_operand_word(lexer, &role));
    }
    return SCAN_NOT_FOUND;
}

static enum ScanDecision scan_word_token(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, uint32_t blanks)
{
    const int32_t first = lexer->lookahead;
    struct OperandWord word = {{0}, NULL, 0, false, false};
    struct OperandRole role = {0, FOLLOW_NOTHING, NULL};
    TSSymbol gap = BLANK;

    lexer->mark_end(lexer);
    if (!read_operand_word(lexer, &word)) {
        return unread_word(lexer, valid, first, blanks);
    }
    if (ASM_PERCENT_MACROS && paste_follows(lexer)) {
        return unread_word(lexer, valid, first, blanks);
    }
    if (label_fits(valid)) {
        return scan_word_label(lexer, valid, scanner,
            ASM_DARWIN_LOCALS && first == 'L' ? LOCAL_LABEL_NAME : GLOBAL_LABEL_NAME, &word);
    }
    if (valid[KEYWORD_WORD]) {
        lexer->mark_end(lexer);
        if (keyword_follows(lexer)) {
            lexer->result_symbol = KEYWORD_WORD;
            return SCAN_FOUND;
        }
        return decided(operand_role(valid, scanner, &word, &role)
            && finish_operand_word(lexer, &role));
    }
    if (!operand_role(valid, scanner, &word, &role)) {
        if (ASM_AT_NAMES
            && valid[SPECIFIED_SYMBOL]
            && lexer->lookahead == '@'
            && !(blanks > 0 && (valid[OPERAND_GAP] || blank_fits(first, valid, &gap)))) {
            lexer->mark_end(lexer);
            advance(lexer);
            lexer->result_symbol = SPECIFIED_SYMBOL;
            return decided(at_specifier_follows(lexer));
        }
        return unread_word(lexer, valid, first, blanks);
    }
    lexer->mark_end(lexer);
    return decided(finish_operand_word(lexer, &role));
}

static enum ScanDecision scan_digit_label(TSLexer *lexer, const bool *valid, bool dollar,
    struct NumberRead *number)
{
    const TSSymbol symbol = dollar ? DOLLAR_LABEL_NAME : NUMERIC_LABEL_NAME;

    lexer->mark_end(lexer);
    if (advance_blanks(lexer, number) && lexer->lookahead == ':' && valid[symbol]) {
        lexer->result_symbol = symbol;
        return SCAN_FOUND;
    }
    if (dollar && valid[DOLLAR_LABEL]) {
        lexer->result_symbol = DOLLAR_LABEL;
        return SCAN_FOUND;
    }
    return SCAN_NOT_FOUND;
}

static bool unread_word_fits(int32_t first, const bool *valid, uint32_t blanks)
{
    TSSymbol symbol = BLANK;

    return (blanks > 0 && (blank_fits(first, valid, &symbol) || valid[OPERAND_GAP]))
        || (closable(valid) && closes_before(first, valid));
}

static enum ScanDecision scan_digit_word(TSLexer *lexer, const bool *valid, uint32_t blanks)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool stray = false;
    bool dollar = false;
    unsigned char cases = 0;
    const int32_t first = lexer->lookahead;
    struct NumberRead read;
    struct NumberRead *number = NULL;
    enum ScanDecision decision = SCAN_UNDECIDED;
    bool covered = false;

    lexer->mark_end(lexer);
    if (!unread_word_fits(first, valid, blanks)) {
        number = number_tracking(&read, first, valid);
    }
    while (is_digit(lexer->lookahead)) {
        take_number_char(lexer, word, &length, number);
    }
    if (lexer->lookahead == '$' && (valid[DOLLAR_LABEL] || valid[DOLLAR_LABEL_NAME])) {
        number_advance(lexer, number);
        dollar = true;
    }
    if (label_fits(valid) && (dollar || !continues_label(lexer->lookahead))) {
        covered = number_covers(number);
        decision = scan_digit_label(lexer, valid, dollar, number);
        if (decision != SCAN_NOT_FOUND || !covered) {
            return decision;
        }
        return decided(number_rest(lexer, number));
    }
    if (dollar) {
        return decided(finish_token(lexer, DOLLAR_LABEL));
    }
    while (word_continues(lexer, continues_label, &stray, number)) {
        cases |= letter_case(lexer->lookahead);
        take_number_char(lexer, word, &length, number);
    }
    if (!stray && valid[SECTION_TYPE_WORD] && is_macho_section_type(word_entry(word), cases)) {
        return decided(finish_token(lexer, SECTION_TYPE_WORD));
    }
    if (number != NULL) {
        return decided(number_rest(lexer, number));
    }
    return unread_word(lexer, valid, first, blanks);
}

static bool starts_group_item(TSLexer *lexer, const struct Scanner *scanner)
{
    const int32_t first = lexer->lookahead;

    if (first == '\\') {
        advance(lexer);
        return lexer->lookahead == '@' || lexer->lookahead == '+' || argument_name_follows(lexer);
    }
    if (first == '$' && ASM_DARWIN_ARGUMENTS) {
        advance(lexer);
        return is_digit(lexer->lookahead);
    }
    if (first == '#') {
        return separates_operand(first);
    }
    return starts_item(first, scanner);
}

static bool bang_starts_operand(TSLexer *lexer)
{
    advance(lexer);
    return cross_joins(lexer, NULL) && lexer->lookahead != '=';
}

static inline __attribute__((always_inline)) enum ScanDecision scan_blank(TSLexer *lexer,
    const bool *valid, const struct Scanner *scanner, uint32_t blanks)
{
    const int32_t first = lexer->lookahead;
    TSSymbol symbol = BLANK;

    if (blanks == 0
        || (!valid[BLANK] && !valid[JOINING_BLANK])
        || (first == ':' && (colon_fits(valid) || colon_joins(valid)))) {
        return SCAN_UNDECIDED;
    }
    if (first == '('
        && valid[BLANK]
        && valid[CALL_ARGUMENTS]
        && scanner->open_calls > 0
        && !valid[ERROR_SENTINEL]) {
        return scan_gap_parenthesis(lexer, valid, scanner, BLANK);
    }
    if (!blank_fits(first, valid, &symbol)) {
        return SCAN_UNDECIDED;
    }
    if (first == '(' && symbol == JOINING_BLANK) {
        return scan_gap_parenthesis(lexer, valid, scanner, JOINING_BLANK);
    }
    if (first == '(' && !scrubs_blank(valid)) {
        return scan_parenthesis(lexer, valid, scanner, true);
    }
    lexer->mark_end(lexer);
    if ((valid[UNCLOSED_ARGUMENTS] || valid[UNCLOSED_CALL]) && !starts_group_item(lexer, scanner)) {
        return scanner_dispatches(first) ? SCAN_UNDECIDED : decided(close_construct(lexer, valid));
    }
    if (first == '!' && !bang_starts_operand(lexer)) {
        return SCAN_NOT_FOUND;
    }
    lexer->result_symbol = symbol;
    return SCAN_FOUND;
}

static enum ScanDecision scan_percent_separator(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, uint32_t blanks)
{
    TSSymbol symbol = BLANK;
    const bool blank = blanks > 0 && blank_fits('%', valid, &symbol);
    const bool item = !(valid[UNCLOSED_ARGUMENTS] || valid[UNCLOSED_CALL])
        || starts_group_item(lexer, scanner);

    lexer->mark_end(lexer);
    advance(lexer);
    if (lexer->lookahead == '%') {
        advance(lexer);
        return decided(finish_token(lexer, SEPARATOR));
    }
    if (blank && item) {
        lexer->result_symbol = symbol;
        return SCAN_FOUND;
    }
    if (blank) {
        return decided(close_construct(lexer, valid));
    }
    if (valid[REMAINDER]) {
        return decided(finish_token(lexer, REMAINDER));
    }
    return decided(ASM_X86_OPERANDS
        && (valid[REGISTER] || valid[PERCENT_CALL])
        && scan_register_after_percent(lexer, valid, scanner));
}

static bool scan_special_symbol(TSLexer *lexer)
{
    advance(lexer);
    if (lexer->lookahead != '.') {
        return false;
    }
    advance(lexer);
    if (!continues_label(lexer->lookahead)) {
        return false;
    }
    while (continues_label(lexer->lookahead)) {
        advance(lexer);
    }
    return finish_token(lexer, SPECIAL_SYMBOL);
}

static enum ScanDecision scan_list_word(TSLexer *lexer, const bool *valid)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    bool stray = false;

    while (word_continues(lexer, continues_label, &stray, NULL)) {
        take_word_char(lexer, word, &length);
    }
    if (!stray && word_role(word_entry(word), KIND_LIST_WORDS, ANY_SCOPE, ANY_CASE) != NULL) {
        return decided(finish_token(lexer, LIST_WORD));
    }
    if (valid[PREPROC_ARGUMENT] || valid[TRAILING_ARGUMENT]) {
        return text_decided(scan_raw_text(lexer,
            valid[PREPROC_ARGUMENT] ? PREPROC_ARGUMENT : TRAILING_ARGUMENT, length > 0));
    }
    return SCAN_NOT_FOUND;
}

static enum ScanDecision scan_question_mark(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner)
{
    lexer->mark_end(lexer);
    advance(lexer);
    if (!cross_joins(lexer, NULL)) {
        return SCAN_NOT_FOUND;
    }
    if (!continues_label(lexer->lookahead)) {
        if (!valid[UNINITIALIZED] && scanner->closed_item) {
            return decided(closable(valid) && close_construct(lexer, valid));
        }
        return decided(finish_token(lexer,
            valid[UNINITIALIZED] ? UNINITIALIZED : CONDITIONAL_QUESTION));
    }
    return decided(!valid[UNINITIALIZED] && closable(valid) && close_construct(lexer, valid));
}

static bool skip_decorators(TSLexer *lexer)
{
    while (lexer->lookahead == '{') {
        while (lexer->lookahead != '}') {
            if (at_line_end(lexer)) {
                return false;
            }
            advance(lexer);
        }
        advance(lexer);
        if (!advance_blanks(lexer, NULL)) {
            return false;
        }
    }
    return true;
}

enum CallForm {
    CALL_FORM_NONE,
    CALL_FORM_STATEMENT,
    CALL_FORM_MNEMONIC,
};

static enum CallForm statement_call_form(TSLexer *lexer, const struct Scanner *scanner)
{
    bool spaced = false;
    enum Follower follower = FOLLOWER_OTHER;

    if (!skip_call_parentheses(lexer)) {
        return CALL_FORM_STATEMENT;
    }
    if (ASM_X86_OPERANDS && lexer->lookahead == '{') {
        return skip_decorators(lexer) && what_follows(lexer, scanner) == FOLLOWER_END
            ? CALL_FORM_STATEMENT
            : CALL_FORM_NONE;
    }
    spaced = is_blank(lexer->lookahead);
    follower = what_follows(lexer, scanner);
    if (follower == FOLLOWER_END) {
        return CALL_FORM_STATEMENT;
    }
    return spaced && follower == FOLLOWER_ITEM ? CALL_FORM_MNEMONIC : CALL_FORM_NONE;
}

static enum ScanDecision scan_open_parenthesis(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, uint32_t blanks)
{
    enum CallForm form = CALL_FORM_NONE;

    if (valid[STATEMENT_CALL] || valid[CALL_MNEMONIC]) {
        lexer->mark_end(lexer);
        form = statement_call_form(lexer, scanner);
        if (form == CALL_FORM_STATEMENT && valid[STATEMENT_CALL]) {
            lexer->result_symbol = STATEMENT_CALL;
            return SCAN_FOUND;
        }
        if (form == CALL_FORM_MNEMONIC && valid[CALL_MNEMONIC] && blanks == 0) {
            lexer->result_symbol = CALL_MNEMONIC;
            return SCAN_FOUND;
        }
        return SCAN_NOT_FOUND;
    }
    if (valid[CALL_ARGUMENTS] || valid[RELOCATION_SUFFIX] || valid[MEMORY_ADDRESS]) {
        return scan_parenthesis(lexer, valid, scanner, false);
    }
    return SCAN_UNDECIDED;
}

static bool call_name_follows(TSLexer *lexer)
{
    while (is_alpha(lexer->lookahead) || is_digit(lexer->lookahead)) {
        advance(lexer);
    }
    return lexer->lookahead == '(';
}

static enum ScanDecision scan_operand_gap(TSLexer *lexer, const bool *valid, uint32_t blanks)
{
    const int32_t first = lexer->lookahead;
    const bool closes = closable(valid) && closes_before(first, valid);

    if (blanks > 0 && !valid[OPERAND_GAP] && valid[CALL_GAP] && is_alpha(first)) {
        lexer->mark_end(lexer);
        lexer->result_symbol = CALL_GAP;
        if (call_name_follows(lexer)) {
            return SCAN_FOUND;
        }
        return closes ? decided(close_construct(lexer, valid)) : SCAN_NOT_FOUND;
    }
    if (!valid[OPERAND_GAP] || blanks == 0 || !starts_gapped_operand(first)) {
        return SCAN_UNDECIDED;
    }
    lexer->mark_end(lexer);
    if (first == '!' && !bang_starts_operand(lexer)) {
        return SCAN_NOT_FOUND;
    }
    lexer->result_symbol = OPERAND_GAP;
    return SCAN_FOUND;
}

struct MarkToken {
    int32_t codepoint;
    TSSymbol symbol;
};

static const struct MarkToken MARK_TOKENS[] = {
    {',', MEMORY_COMMA},
    {'-', RANGE_DASH},
    {'[', INDEX_OPEN},
    {'!', WRITEBACK_BANG},
    {'^', LIST_CARET},
    {')', CALL_CLOSE},
};

static enum ScanDecision scan_mark(TSLexer *lexer, const bool *valid)
{
    const int32_t first = lexer->lookahead;
    size_t index = 0;

    while (index < sizeof(MARK_TOKENS) / sizeof(MARK_TOKENS[0])) {
        if (first == MARK_TOKENS[index].codepoint && valid[MARK_TOKENS[index].symbol]) {
            advance(lexer);
            if (first == '!' && lexer->lookahead == '=') {
                return SCAN_NOT_FOUND;
            }
            return decided(finish_token(lexer, MARK_TOKENS[index].symbol));
        }
        index++;
    }
    return SCAN_UNDECIDED;
}

static enum ScanDecision scan_dollar(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner)
{
    char word[STATEMENT_WORD_CAPACITY] = {0};
    size_t length = 0;
    const bool prefix = valid[DOLLAR] && (valid[ARM_REGISTER] || valid[MEMORY_ADDRESS]);
    const bool darwin = ASM_DARWIN_ARGUMENTS && valid[DARWIN_ARGUMENT];
    const bool label = valid[GLOBAL_LABEL_NAME];

    if (!prefix && !darwin && !label && !valid[DOLLAR_NAME]) {
        return SCAN_UNDECIDED;
    }
    take_word_char(lexer, word, &length);
    if (darwin && take_darwin_argument(lexer)) {
        return SCAN_FOUND;
    }
    if (prefix && !(ASM_ARM_OPERANDS && lexer->lookahead == ':')) {
        return decided(finish_token(lexer, DOLLAR));
    }
    while (is_word_char(lexer->lookahead)) {
        take_word_char(lexer, word, &length);
    }
    lexer->mark_end(lexer);
    if (label
        && advance_blanks(lexer, NULL)
        && lexer->lookahead == ':'
        && scan_colon_label(lexer, valid, scanner, GLOBAL_LABEL_NAME, word, word_entry(word))) {
        return SCAN_FOUND;
    }
    lexer->result_symbol = DOLLAR_NAME;
    return valid[DOLLAR_NAME] ? SCAN_FOUND : SCAN_NOT_FOUND;
}

static bool scan_altmacro_string(TSLexer *lexer)
{
    const int32_t quote = lexer->lookahead;
    int32_t codepoint = 0;
    unsigned nest = 0;
    bool escaped = false;

    advance(lexer);
    while (!at_line_end(lexer)) {
        codepoint = lexer->lookahead;
        advance(lexer);
        if (codepoint == '!') {
            if (!at_line_end(lexer)) {
                advance(lexer);
            }
        } else if (quote == '<' && codepoint == '<') {
            nest++;
        } else if (quote == '<' && codepoint == '>') {
            if (nest == 0) {
                break;
            }
            nest--;
        } else if (quote == '\'' && codepoint == '\'' && !escaped) {
            if (lexer->lookahead != '\'') {
                break;
            }
            advance(lexer);
        }
        escaped = codepoint == '\\' && !escaped;
    }
    return finish_token(lexer, ALTMACRO_STRING);
}

static enum ScanDecision scan_expected_token(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, uint32_t blanks)
{
    const int32_t first = lexer->lookahead;
    const enum ScanDecision mark = scan_mark(lexer, valid);

    if (mark != SCAN_UNDECIDED) {
        return mark;
    }
    if (scanner->altmacro && valid[ALTMACRO_STRING] && (first == '<' || first == '\'')) {
        return decided(scan_altmacro_string(lexer));
    }
    if (first == ':' && colon_fits(valid)) {
        return scan_colon(lexer, valid, blanks);
    }
    if (first == '(') {
        return scan_open_parenthesis(lexer, valid, scanner, blanks);
    }
    if (first == '.' && valid[SPECIAL_SYMBOL]) {
        lexer->mark_end(lexer);
        return decided(scan_special_symbol(lexer));
    }
    if (first == '.' && (valid[REGISTER_ALIAS_WORD] || valid[NEON_ALIAS_WORD])) {
        return decided(scan_register_alias_word(lexer, valid));
    }
    if (first == '.' && valid[LIST_WORD]) {
        return scan_list_word(lexer, valid);
    }
    if (is_alpha(first) && (valid[SYNTAX_PREFIX] || valid[SYNTAX_NOPREFIX])) {
        return decided(scan_syntax_argument(lexer, valid));
    }
    if (ASM_GNU_SYNTAX && first == '$') {
        return scan_dollar(lexer, valid, scanner);
    }
    return SCAN_UNDECIDED;
}

static enum ScanDecision scan_percent_operand(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, const struct Gap *gap)
{
    TSSymbol symbol = BLANK;

    if (scanner->altmacro && valid[ALTMACRO_PERCENT]) {
        advance(lexer);
        return decided(finish_token(lexer, ALTMACRO_PERCENT));
    }
    if (ASM_PERCENT_SEPARATOR && valid[SEPARATOR]) {
        return scan_percent_separator(lexer, valid, scanner, gap->blanks);
    }
    if (!ASM_PERCENT_MACROS && gap->blanks > 0 && blank_fits('%', valid, &symbol)) {
        return scan_blank(lexer, valid, scanner, gap->blanks);
    }
    if (ASM_PERCENT_MACROS || valid[REMAINDER]) {
        return scan_percent(lexer, valid, scanner, gap);
    }
    if (ASM_X86_OPERANDS && (valid[REGISTER] || valid[PERCENT_CALL])) {
        return decided(scan_percent_register(lexer, valid, scanner));
    }
    return SCAN_UNDECIDED;
}

static enum ScanDecision scan_word_operand(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, uint32_t blanks)
{
    if (valid[RELOCATION_NAME]) {
        return scan_relocation_name(lexer, valid);
    }
    if (operand_word_fits(valid, scanner) || valid[KEYWORD_WORD]) {
        return scan_word_token(lexer, valid, scanner, blanks);
    }
    return SCAN_UNDECIDED;
}

static enum ScanDecision scan_operand_token(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, const struct Gap *gap)
{
    const int32_t first = lexer->lookahead;
    const uint32_t blanks = gap->blanks;
    enum ScanDecision decision = SCAN_UNDECIDED;

    if (first == '%') {
        decision = scan_percent_operand(lexer, valid, scanner, gap);
    } else if (is_alpha(first) && !statement_role_fits(valid)) {
        decision = scan_word_operand(lexer, valid, scanner, blanks);
    }
    if (decision != SCAN_UNDECIDED) {
        return decision;
    }
    if (is_digit(first) && (valid[SECTION_TYPE_WORD] || valid[DOLLAR_LABEL])) {
        return scan_digit_word(lexer, valid, blanks);
    }
    if (first == '{'
        && (valid[DECORATOR]
            || valid[PSEUDO_PREFIX]
            || valid[BRACE_OPEN]
            || (ASM_PERCENT_MACROS && valid[BLANK]))) {
        return scan_braced(lexer, valid, scanner, blanks);
    }
    if (first == '?' && (valid[CONDITIONAL_QUESTION] || valid[UNINITIALIZED])) {
        return scan_question_mark(lexer, valid, scanner);
    }
    decision = scan_blank(lexer, valid, scanner, blanks);
    if (decision == SCAN_UNDECIDED) {
        decision = scan_operand_gap(lexer, valid, blanks);
    }
    if (decision != SCAN_UNDECIDED) {
        return decision;
    }
    return scan_expected_token(lexer, valid, scanner, blanks);
}

static inline __attribute__((always_inline)) enum ScanDecision scan_open_content(TSLexer *lexer,
    const bool *valid, bool closing, bool past_joins)
{
    bool glued = !is_blank(lexer->lookahead);

    if (valid[STRING_CONTENT]) {
        return decided(scan_string_content(lexer, valid));
    }
    if (glued && valid[LIST_WORD] && lexer->lookahead == '.') {
        return scan_list_word(lexer, valid);
    }
    if (ASM_PERCENT_MACROS && glued && valid[PREPROC_ARGUMENT] && glue_fits(lexer, valid)) {
        return decided(scan_glued(lexer, valid, closing));
    }
    if (valid[PREPROC_ARGUMENT]) {
        return scan_preproc_rest(lexer, valid);
    }
    if (glued && valid[RELOCATION_SPECIFIER] && is_alpha(lexer->lookahead)) {
        return decided(scan_relocation_specifier(lexer));
    }
    if (glued
        && ASM_WORD_JOINS
        && lexer->lookahead == '\\'
        && (glued_escape_fits(valid) || valid[GLUED_TEXT])) {
        if (!skip_joins(lexer)) {
            return SCAN_NOT_FOUND;
        }
        glued = !is_blank(lexer->lookahead);
    }
    if (glued && (past_joins || lexer->lookahead != '\\') && glue_fits(lexer, valid)) {
        return decided(scan_glued(lexer, valid, closing));
    }
    return SCAN_UNDECIDED;
}

static __attribute__((cold, noinline)) enum ScanDecision scan_joined_content(TSLexer *lexer,
    const bool *valid, bool closing)
{
    return scan_open_content(lexer, valid, closing, true);
}

static bool scan_opcode_extension(TSLexer *lexer)
{
    const int32_t mark = lexer->lookahead;

    advance(lexer);
    if (mark == '/' ? lexer->lookahead < '0' || lexer->lookahead > '7' : lexer->lookahead != 'r') {
        return false;
    }
    advance(lexer);
    lexer->mark_end(lexer);
    while (is_blank(lexer->lookahead)) {
        advance(lexer);
    }
    if (lexer->lookahead != ',') {
        return false;
    }
    lexer->result_symbol = OPCODE_EXTENSION;
    return true;
}

static bool marker_rest_fits(const TSLexer *lexer, const bool *valid)
{
    if (at_line_end(lexer)) {
        return false;
    }
    return (valid[MARKER_REST] && lexer->lookahead != '"')
        || (valid[FLAGS_REST] && !is_digit(lexer->lookahead));
}

static bool scan_marker_rest(TSLexer *lexer, const bool *valid)
{
    const TSSymbol symbol = valid[MARKER_REST] ? MARKER_REST : FLAGS_REST;

    while (!at_line_end(lexer)) {
        advance(lexer);
    }
    return finish_token(lexer, symbol);
}

static enum ScanDecision scan_line_token(TSLexer *lexer, const bool *valid,
    const struct Scanner *scanner, const struct Gap *gap, bool closing)
{
    TSSymbol raw = RAW_WORD;
    enum ScanDecision decision = SCAN_UNDECIDED;

    if (marker_rest_fits(lexer, valid)) {
        return decided(scan_marker_rest(lexer, valid));
    }
    if (valid[OPCODE_EXTENSION] && (lexer->lookahead == '/' || lexer->lookahead == '+')) {
        return decided(scan_opcode_extension(lexer));
    }
    if (valid[LINE_FILE] && line_file_starts(lexer, gap)) {
        return text_decided(scan_raw_text(lexer, LINE_FILE, false));
    }
    if (valid[TRAILING_ARGUMENT]
        && raw_text_starts(lexer, TRAILING_ARGUMENT)
        && !value_continues(lexer->lookahead, valid, gap->blanks)) {
        return text_decided(scan_raw_text(lexer, TRAILING_ARGUMENT, false));
    }
    if (raw_word_fits(valid, &raw) && raw_text_starts(lexer, raw)) {
        return text_decided(scan_raw_text(lexer, raw, false));
    }
    if (operands_follow(lexer, valid, scanner)) {
        return decided(scan_operands(lexer, valid, scanner));
    }
    decision = scan_operand_token(lexer, valid, scanner, gap);
    if (decision != SCAN_UNDECIDED) {
        return decision;
    }
    if (ASM_AT_NAMES && valid[SPECIFIED_SYMBOL] && starts_specified_symbol(lexer->lookahead)) {
        return decided(scan_specified_symbol(lexer));
    }
    if (valid[DARWIN_ARGUMENT] && lexer->lookahead == '$') {
        return decided(scan_darwin_argument(lexer, valid, closing));
    }
    return SCAN_UNDECIDED;
}

static bool scan_stray_backslash(TSLexer *lexer, const bool *valid)
{
    TSSymbol raw = TRAILING_ARGUMENT;

    if (valid[TRAILING_ARGUMENT] || raw_word_fits(valid, &raw)) {
        return scan_raw_text(lexer, raw, false);
    }
    return closable(valid) && closes_before('\\', valid) && close_construct(lexer, valid);
}

struct Pushback {
    TSLexer lexer;
    TSLexer *source;
    uint32_t columns;
    bool marked;
};

static void pushback_advance(TSLexer *lexer, bool skipping)
{
    struct Pushback *pushback = (struct Pushback *)lexer;

    if (pushback->columns > 0) {
        pushback->columns = 0;
    } else {
        pushback->source->advance(pushback->source, skipping);
    }
    lexer->lookahead = pushback->source->lookahead;
}

static void pushback_mark_end(TSLexer *lexer)
{
    struct Pushback *pushback = (struct Pushback *)lexer;

    pushback->marked = true;
    if (pushback->columns == 0) {
        pushback->source->mark_end(pushback->source);
    }
}

static uint32_t pushback_get_column(TSLexer *lexer)
{
    struct Pushback *pushback = (struct Pushback *)lexer;

    return pushback->source->get_column(pushback->source) - pushback->columns;
}

static bool pushback_at_included_range_start(const TSLexer *lexer)
{
    const struct Pushback *pushback = (const struct Pushback *)lexer;

    return pushback->columns == 0 && pushback->source->is_at_included_range_start(pushback->source);
}

static bool pushback_eof(const TSLexer *lexer)
{
    const struct Pushback *pushback = (const struct Pushback *)lexer;

    return pushback->columns == 0 && pushback->source->eof(pushback->source);
}

static void pushback_log(const TSLexer *lexer __attribute__((unused)),
    const char *format __attribute__((unused)), ...)
{
}

static inline bool starts_run_item(int32_t codepoint, const struct Scanner *scanner)
{
    return codepoint == '\\'
        || (codepoint == '$' && ASM_DARWIN_ARGUMENTS)
        || starts_item(codepoint, scanner);
}

static bool scan_call_line(TSLexer *lexer)
{
    advance(lexer);
    while (is_blank(lexer->lookahead)) {
        advance(lexer);
    }
    return finish_token(lexer, CALL_NEWLINE);
}

static bool scan_after_gap(TSLexer *lexer, const bool *valid, const struct Scanner *scanner,
    bool *closes_input, const struct Gap *gap, bool closing)
{
    const bool recovering = valid[ERROR_SENTINEL];
    const bool in_call = scanner->open_calls > 0 && !recovering;
    enum ScanDecision decision = SCAN_UNDECIDED;
    struct NumberRead number;
    bool line_start = false;

    if (in_call && valid[CALL_NEWLINE] && lexer->lookahead == '\n') {
        return scan_call_line(lexer);
    }
    if (recovering && scanner->open_calls > 0 && lexer->lookahead == '\n') {
        return finish_token(lexer, UNCLOSED_CALL);
    }
    if (gap->blanks > 0 && separates_list(valid) && scrubber_keeps_blank(lexer->lookahead)) {
        lexer->mark_end(lexer);
        lexer->result_symbol = BLANK;
        return true;
    }
    if (!recovering) {
        decision = scan_line_token(lexer, valid, scanner, gap, closing);
    }
    if (decision != SCAN_UNDECIDED) {
        return decision == SCAN_FOUND;
    }
    switch (closing_decision(lexer, valid, closing)) {
        case CLOSING_CLOSES:
            return close_construct(lexer, valid);
        case CLOSING_STAYS_OPEN:
            return false;
        default:
            break;
    }
    if (lexer->eof(lexer)) {
        return !scanner->ended_input
            && scan_end_of_input(lexer, valid, recovering, scanner->closed_input, closes_input);
    }
    if (recovering && starts_label(lexer->lookahead)) {
        return scan_stray_label(lexer, valid);
    }
    if (statement_word_fits(lexer, valid)) {
        return scan_statement_word(lexer, valid, scanner);
    }
    if (number_starts(&number, lexer->lookahead, valid)) {
        return scan_number(lexer, &number);
    }
    if (!ASM_GNU_SYNTAX && lexer->lookahead == '#' && valid[LINE_MARK]) {
        return scan_hash(lexer, valid, recovering, gap, closing, false);
    }
    if (!scanner_dispatches(lexer->lookahead) || (in_call && cpp_passes(lexer->lookahead))) {
        return false;
    }
    line_start = valid[COMMENT_LINE] && !recovering && starts_line(lexer, gap, 0);
    switch (lexer->lookahead) {
        case '/':
            return scan_slash(lexer, valid, recovering, closing, line_start);
        case '#':
            return scan_hash(lexer, valid, recovering, gap, closing, line_start);
        case '@':
            return scan_at(lexer, valid, recovering, gap->glued, closing, line_start);
        case ';':
            return scan_semicolon(lexer, valid, recovering, closing, line_start);
        default:
            return false;
    }
}

static __attribute__((cold, noinline)) void start_pushback(struct Pushback *pushback,
    TSLexer *source, uint32_t columns)
{
    pushback->lexer.lookahead = '\\';
    pushback->lexer.result_symbol = 0;
    pushback->lexer.advance = pushback_advance;
    pushback->lexer.mark_end = pushback_mark_end;
    pushback->lexer.get_column = pushback_get_column;
    pushback->lexer.is_at_included_range_start = pushback_at_included_range_start;
    pushback->lexer.eof = pushback_eof;
    pushback->lexer.log = pushback_log;
    pushback->source = source;
    pushback->columns = columns;
    pushback->marked = false;
}

static __attribute__((cold, noinline)) bool finish_pushback(const struct Pushback *pushback,
    bool found)
{
    if (found) {
        pushback->source->result_symbol = pushback->lexer.result_symbol;
        if (!pushback->marked && pushback->columns == 0) {
            pushback->source->mark_end(pushback->source);
        }
    }
    return found;
}

static bool scan_ignored_text(TSLexer *lexer)
{
    if (lexer->eof(lexer)) {
        return false;
    }
    while (!lexer->eof(lexer)) {
        advance(lexer);
    }
    return finish_token(lexer, IGNORED_TEXT);
}

static bool scan(TSLexer *lexer, const bool *valid, const struct Scanner *scanner,
    bool *closes_input)
{
    const bool recovering = valid[ERROR_SENTINEL];
    const bool closing = closable(valid);
    enum ScanDecision decision = SCAN_UNDECIDED;
    struct Gap gap = {0, 0, 0, !is_blank(lexer->lookahead), false, false};
    struct Pushback pushback;
    struct Pushback *pushed = NULL;
    TSLexer *source = lexer;
    bool found = false;

    if (!recovering && valid[IGNORED_TEXT]) {
        return scan_ignored_text(lexer);
    }
    if (!recovering) {
        decision = scan_open_content(lexer, valid, closing, false);
    }
    if (decision != SCAN_UNDECIDED) {
        return decision == SCAN_FOUND;
    }
    if (!skip_gap(lexer, &gap)) {
        if (!ASM_GNU_SYNTAX) {
            return !recovering && scan_stray_backslash(lexer, valid);
        }
        start_pushback(&pushback, lexer, gap.backslash_columns);
        pushed = &pushback;
        source = &pushback.lexer;
    }
    if (!recovering
        && gap.blanks == 0
        && (pushed == NULL ? gap.joined : gap.backslash_columns == 1)) {
        decision = scan_joined_content(source, valid, closing);
    }
    found = decision == SCAN_UNDECIDED
        ? scan_after_gap(source, valid, scanner, closes_input, &gap, closing)
        : decision == SCAN_FOUND;
    return pushed == NULL ? found : finish_pushback(pushed, found);
}

#define ASM_CONCAT_(a, b)  a##b
#define ASM_CONCAT(a, b)   ASM_CONCAT_(a, b)
#define ASM_EXPORT(suffix) ASM_CONCAT(ASM_CONCAT(tree_sitter_, ASM_GRAMMAR_NAME), suffix)

void *ASM_EXPORT(_external_scanner_create)(void);
void ASM_EXPORT(_external_scanner_destroy)(void *payload);
unsigned ASM_EXPORT(_external_scanner_serialize)(void *payload, char *buffer);
void ASM_EXPORT(_external_scanner_deserialize)(void *payload, const char *buffer, unsigned length);
bool ASM_EXPORT(_external_scanner_scan)(void *payload, TSLexer *lexer, const bool *valid_symbols);

void *ASM_EXPORT(_external_scanner_create)(void)
{
    struct Scanner *scanner = ts_calloc(1, sizeof(struct Scanner));

    scanner->x86_syntax = DEFAULT_X86_SYNTAX;
    return scanner;
}

void ASM_EXPORT(_external_scanner_destroy)(void *payload)
{
    ts_free(payload);
}

unsigned ASM_EXPORT(_external_scanner_serialize)(void *payload, char *buffer)
{
    const struct Scanner *scanner = payload;
    unsigned length = 1;

    if (!scanner->closed_input
        && !scanner->ended_input
        && !scanner->closed_item
        && !scanner->comment_line
        && !scanner->altmacro
        && scanner->x86_syntax == DEFAULT_X86_SYNTAX
        && scanner->open_calls == 0) {
        return 0;
    }
    buffer[0] = (char)((scanner->closed_input ? CLOSED_INPUT_BIT : 0U)
        | (scanner->ended_input ? ENDED_INPUT_BIT : 0U)
        | (scanner->closed_item ? CLOSED_ITEM_BIT : 0U)
        | (scanner->comment_line ? COMMENT_LINE_BIT : 0U) | (scanner->altmacro ? ALTMACRO_BIT : 0U)
        | ((unsigned)scanner->x86_syntax << X86_SYNTAX_SHIFT));
    if (scanner->open_calls == 0) {
        return length;
    }
    while (length <= OPEN_CALLS_BYTES) {
        buffer[length] = (char)((scanner->open_calls >> ((length - 1) * BYTE_BITS)) & BYTE_MASK);
        length++;
    }
    return length;
}

void ASM_EXPORT(_external_scanner_deserialize)(void *payload, const char *buffer, unsigned length)
{
    struct Scanner *scanner = payload;
    const unsigned char state = length > 0 ? (unsigned char)buffer[0] : 0;
    unsigned index = 1;

    scanner->closed_input = (state & CLOSED_INPUT_BIT) != 0;
    scanner->ended_input = (state & ENDED_INPUT_BIT) != 0;
    scanner->closed_item = (state & CLOSED_ITEM_BIT) != 0;
    scanner->comment_line = (state & COMMENT_LINE_BIT) != 0;
    scanner->altmacro = (state & ALTMACRO_BIT) != 0;
    scanner->x86_syntax = length > 0
        ? (unsigned char)(((unsigned)state >> X86_SYNTAX_SHIFT) & (X86_INTEL | X86_NOPREFIX))
        : DEFAULT_X86_SYNTAX;
    scanner->open_calls = 0;
    while (index < length && index <= OPEN_CALLS_BYTES) {
        scanner->open_calls |= (uint32_t)(unsigned char)buffer[index] << ((index - 1) * BYTE_BITS);
        index++;
    }
}

static bool closes_before_item(TSSymbol symbol)
{
    if (symbol < FIRST_CLOSING_TOKEN || symbol > LAST_CLOSING_TOKEN) {
        return false;
    }
    return !ASM_GNU_SYNTAX && symbol == MISSING_EXPRESSION;
}

static void follow_calls(struct Scanner *scanner, TSSymbol symbol)
{
    if (!ASM_GNU_SYNTAX) {
        return;
    }
    if (symbol == CALL_ARGUMENTS || symbol == STATEMENT_CALL || symbol == CALL_MNEMONIC) {
        scanner->open_calls++;
        return;
    }
    if (scanner->open_calls > 0 && (symbol == CALL_CLOSE || symbol == UNCLOSED_CALL)) {
        scanner->open_calls--;
        return;
    }
    if (symbol == CALL_RESET || starts_statement(symbol)) {
        scanner->open_calls = 0;
    }
}

static bool scan_call_reset(TSLexer *lexer, const bool *valid, const struct Scanner *scanner)
{
    if (scanner->open_calls == 0
        || valid[ERROR_SENTINEL]
        || !valid[CALL_RESET]
        || !top_level(valid)) {
        return false;
    }
    lexer->mark_end(lexer);
    lexer->result_symbol = CALL_RESET;
    return true;
}

static bool scan_comment_newline(TSLexer *lexer, const bool *valid, const struct Scanner *scanner)
{
    if (!scanner->comment_line || !valid[COMMENT_NEWLINE] || lexer->lookahead != '\n') {
        return false;
    }
    advance(lexer);
    return finish_token(lexer, COMMENT_NEWLINE);
}

bool ASM_EXPORT(_external_scanner_scan)(void *payload, TSLexer *lexer, const bool *valid_symbols)
{
    struct Scanner *scanner = payload;
    bool closes_input = false;
    bool found = false;

    found = scan_comment_newline(lexer, valid_symbols, scanner)
        || scan_call_reset(lexer, valid_symbols, scanner)
        || scan(lexer, valid_symbols, scanner, &closes_input);
    scanner->closed_input = closes_input;
    scanner->ended_input = found && lexer->result_symbol == IGNORED_TEXT;
    scanner->comment_line = found && lexer->result_symbol == COMMENT_LINE;
    scanner->closed_item = found && closes_before_item(lexer->result_symbol);
    if (found) {
        follow_x86_syntax(scanner, lexer->result_symbol);
        follow_calls(scanner, lexer->result_symbol);
        follow_altmacro(scanner, lexer->result_symbol);
    }
    return found;
}

#endif /* TREE_SITTER_ASM_SCANNER_H */
