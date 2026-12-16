// SPDX-License-Identifier: MIT

import type { PreprocessorStructure } from './nasm.ts';
import { Keywords } from './source.ts';

export interface Shaped {
    keywords: Keywords;
    role: (word: string) => string;
}

const GENERIC_DIRECTIVE = 'GENERIC_DIRECTIVE';
const PREPROC_DIRECTIVE = 'PREPROC_DIRECTIVE';

const GNU_HANDLER_FORMS: [string, string[]][] = [
    ['NONE_DIRECTIVE', [
        'read.c:s_purgem',
        'dw2gencfi.c:dot_cfi_endproc',
        'dw2gencfi.c:dot_cfi(DW_CFA_remember_state)',
        'dw2gencfi.c:dot_cfi(DW_CFA_restore_state)',
        'dw2gencfi.c:dot_cfi(DW_CFA_GNU_window_save)',
        'dw2gencfi.c:dot_cfi(DW_CFA_AARCH64_negate_ra_state)',
        'dw2gencfi.c:dot_cfi(DW_CFA_AARCH64_negate_ra_state_with_pc)',
        'dw2gencfi.c:dot_cfi(0x104)',
        'obj-coff.c:obj_coff_bss',
        'obj-coff.c:obj_coff_endef',
        'obj-coff-seh.c:obj_coff_seh_32',
        'obj-coff-seh.c:obj_coff_seh_eh',
        'obj-coff-seh.c:obj_coff_seh_endproc',
        'obj-coff-seh.c:obj_coff_seh_endprologue',
        'obj-coff-seh.c:obj_coff_seh_handlerdata',
        'obj-coff-seh-aarch64.c:obj_coff_seh_endepilogue',
        'obj-coff-seh-aarch64.c:obj_coff_seh_endproc',
        'obj-coff-seh-aarch64.c:obj_coff_seh_endprologue',
        'obj-coff-seh-aarch64.c:obj_coff_seh_handlerdata',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_set_fp)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_next)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_nop)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_pac_sign_lr)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_startepilogue',
        'obj-macho.c:obj_mach_o_base_section',
        'obj-macho.c:obj_mach_o_fileprop',
        'read.c:s_abort',
        'read.c:s_bundle_lock',
        'read.c:s_bundle_unlock',
        'read.c:s_err',
        'read.c:s_func(1)',
        'read.c:s_mexit',
        'tc-aarch64.c:s_aarch64_cfi_b_key_frame',
        'tc-aarch64.c:s_aarch64_mte_tagged_frame',
        'tc-aarch64.c:s_even',
        'tc-arm.c:s_arm',
        'tc-arm.c:s_arm_unwind_cantunwind',
        'tc-arm.c:s_arm_unwind_fnend',
        'tc-arm.c:s_arm_unwind_fnstart',
        'tc-arm.c:s_arm_unwind_handlerdata',
        'tc-arm.c:s_arm_unwind_pacspval',
        'tc-arm.c:s_even',
        'tc-arm.c:s_force_thumb',
        'tc-arm.c:s_ltorg',
        'tc-arm.c:s_thumb',
        'tc-arm.c:s_thumb_func',
    ]],
    ['REST_DIRECTIVE', [
        'listing.c:listing_eject',
        'listing.c:listing_list',
        'listing.c:listing_nopage',
        'obj-coff.c:obj_coff_popsection',
        'obj-coff.c:obj_coff_previous',
        'obj-coff-seh.c:obj_coff_seh_code',
        'obj-coff-seh-aarch64.c:obj_coff_seh_code',
        'obj-elf.c:obj_elf_popsection',
        'obj-elf.c:obj_elf_previous',
        'obj-macho.c:obj_mach_o_debug_section',
        'obj-macho.c:obj_mach_o_known_section',
        'obj-macho.c:obj_mach_o_objc_section',
        'obj-macho.c:obj_mach_o_opt_tgt_section',
        'tc-aarch64.c:s_ltorg',
        'tc-i386.c:set_16bit_gcc_code_flag',
        'tc-i386.c:set_allow_index_reg',
        'tc-i386.c:set_code_flag',
        'tc-i386.c:set_intel_mnemonic',
    ]],
    ['END_DIRECTIVE', [
        'read.c:s_end',
    ]],
    ['EXPRESSIONS_DIRECTIVE', [
        'dw2gencfi.c:dot_cfi(DW_CFA_def_cfa_offset)',
        'dw2gencfi.c:dot_cfi(0x100)',
        'dw2gencfi.c:dot_cfi_lsda',
        'dw2gencfi.c:dot_cfi_personality',
        'dwarf2dbg.c:dwarf2_directive_loc_mark_labels',
        'obj-coff.c:obj_coff_dim',
        'obj-coff.c:obj_coff_line',
        'obj-coff.c:obj_coff_ln',
        'obj-coff.c:obj_coff_scl',
        'obj-coff.c:obj_coff_size',
        'obj-coff.c:obj_coff_type',
        'obj-coff.c:obj_coff_val',
        'obj-coff-seh.c:obj_coff_seh_stackalloc',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_fplr)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_fplr_x)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_r19r20_x)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_add_fp)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_stackalloc',
        'obj-elf.c:obj_elf_line',
        'obj-elf.c:obj_elf_subsection',
        'read.c:cons',
        'read.c:s_bundle_align_mode',
        'read.c:s_cv_comp',
        'read.c:s_errwarn_if',
        'read.c:s_fail',
        'read.c:s_fill',
        'read.c:s_leb128',
        'read.c:s_mri',
        'read.c:s_nops',
        'read.c:s_org',
        'read.c:s_rva',
        'read.c:s_space',
        "stabs.c:s_stab('n')",
        "stabs.c:s_stab('d')",
        'tc-aarch64.c:s_aarch64_cons',
        'tc-aarch64.c:s_aarch64_inst',
        'tc-aarch64.c:s_secidx',
        'tc-aarch64.c:s_secrel',
        'tc-aarch64.c:s_tlsdescadd',
        'tc-aarch64.c:s_tlsdesccall',
        'tc-aarch64.c:s_tlsdescldr',
        'tc-arm.c:pe_directive_secrel',
        'tc-arm.c:s_arm_elf_cons',
        'tc-arm.c:s_arm_elf_inst',
        'tc-arm.c:s_arm_rel31',
        'tc-arm.c:s_arm_tls_descseq',
        'tc-arm.c:s_arm_unwind_personalityindex',
        'tc-arm.c:s_arm_unwind_raw',
        'tc-arm.c:s_code',
        'tc-i386.c:pe_directive_secidx',
        'tc-i386.c:pe_directive_secrel',
        'tc-i386.c:signed_cons',
    ]],
    ['OPTIONAL_EXPRESSIONS_DIRECTIVE', [
        'listing.c:listing_psize',
        'obj-elf.c:obj_elf_bss',
        'obj-elf.c:obj_elf_data',
        'obj-elf.c:obj_elf_struct',
        'obj-elf.c:obj_elf_text',
        'read.c:s_align_bytes',
        'read.c:s_align_ptwo',
        'read.c:s_data',
        'read.c:s_nop',
        'read.c:s_struct',
        'read.c:s_text',
    ]],
    ['FLOATS_DIRECTIVE', [
        'read.c:float_cons',
        'tc-arm.c:s_arm_float_cons',
    ]],
    ['NAMES_DIRECTIVE', [
        'dw2gencfi.c:dot_cfi_sections',
        'obj-coff.c:obj_coff_weak',
        'obj-elf.c:obj_elf_local',
        'obj-elf.c:obj_elf_visibility',
        'obj-elf.c:obj_elf_vtable_inherit',
        'obj-elf.c:obj_elf_weak',
        'obj-macho.c:obj_mach_o_sym_qual',
        'read.c:s_globl',
        'read.c:s_purgem',
        'read.c:s_weakref',
    ]],
    ['NAME_EXPRESSIONS_DIRECTIVE', [
        'obj-coff.c:obj_coff_bss',
        'obj-elf.c:obj_elf_size',
        'obj-elf.c:obj_elf_vtable_entry',
        'read.c:s_lsym',
        'read.c:s_set',
        'tc-arm.c:s_thumb_set',
    ]],
    ['STRINGS_DIRECTIVE', [
        'obj-coff.c:obj_coff_ident',
        'obj-elf.c:obj_elf_ident',
        'read.c:s_base64',
        'read.c:stringer',
    ]],
    ['STRING_DIRECTIVE', [
        'obj-elf.c:obj_elf_version',
        'read.c:s_file',
        'read.c:s_include',
        'read.c:s_print',
    ]],
    ['OPTIONAL_STRING_DIRECTIVE', [
        'read.c:s_errwarn',
    ]],
    ['STRING_EXPRESSIONS_DIRECTIVE', [
        'read.c:s_incbin',
        "stabs.c:s_stab('s')",
        'stabs.c:s_xstab',
    ]],
    ['TEXT_DIRECTIVE', [
        'read.c:s_ignore',
        'tc-aarch64.c:s_aarch64_arch',
        'tc-aarch64.c:s_aarch64_arch_extension',
        'tc-aarch64.c:s_aarch64_cpu',
        'tc-arm.c:s_arm_arch',
        'tc-arm.c:s_arm_arch_extension',
        'tc-arm.c:s_arm_cpu',
        'tc-arm.c:s_arm_fpu',
        'tc-arm.c:s_arm_object_arch',
        'tc-i386.c:s_noopt',
    ]],
    ['WORD_DIRECTIVE', [
        'dw2gencfi.c:dot_cfi_startproc',
        'obj-coff-seh.c:obj_coff_seh_pushframe',
        'read.c:s_linkonce',
        'tc-arm.c:s_syntax',
        'tc-arm.c:set_fp16_format',
        'tc-i386.c:set_check',
    ]],
    ['WORDS_DIRECTIVE', [
        'dwarf2dbg.c:dwarf2_directive_file',
        'dwarf2dbg.c:dwarf2_directive_loc',
        'obj-coff.c:obj_coff_loc',
        'read.c:s_linefile',
    ]],
    ['SECTION_DIRECTIVE', [
        'obj-coff.c:obj_coff_section',
        'obj-elf.c:obj_elf_section',
        'obj-macho.c:obj_mach_o_section',
        'obj-macho.c:obj_mach_o_zerofill',
    ]],
    ['TYPE_DIRECTIVE', [
        'obj-elf.c:obj_elf_type',
    ]],
    ['SYMVER_DIRECTIVE', [
        'obj-elf.c:obj_elf_symver',
    ]],
    ['REGISTERS_DIRECTIVE', [
        'dw2gencfi.c:dot_cfi(DW_CFA_offset)',
        'dw2gencfi.c:dot_cfi(DW_CFA_val_offset)',
        'dw2gencfi.c:dot_cfi(0x102)',
        'dw2gencfi.c:dot_cfi(DW_CFA_def_cfa)',
        'dw2gencfi.c:dot_cfi(DW_CFA_register)',
        'dw2gencfi.c:dot_cfi(DW_CFA_def_cfa_register)',
        'dw2gencfi.c:dot_cfi(DW_CFA_restore)',
        'dw2gencfi.c:dot_cfi(DW_CFA_undefined)',
        'dw2gencfi.c:dot_cfi(DW_CFA_same_value)',
        'dw2gencfi.c:dot_cfi(0x101)',
        'dw2gencfi.c:dot_cfi_val_encoded_addr',
        'obj-coff-seh.c:obj_coff_seh_pushreg',
        'obj-coff-seh.c:obj_coff_seh_save',
        'obj-coff-seh.c:obj_coff_seh_setframe',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_reg)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_reg_x)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_regp)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_regp_x)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_fregp)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_fregp_x)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_freg)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_freg_x)',
        'obj-coff-seh-aarch64.c:obj_coff_seh_save_reg(unwind_save_lrpair)',
        'tc-arm.c:s_arm_unwind_movsp',
        'tc-arm.c:s_arm_unwind_pad',
        'tc-arm.c:s_arm_unwind_save',
        'tc-arm.c:s_arm_unwind_setfp',
    ]],
    ['CFI_ESCAPE_DIRECTIVE', [
        'dw2gencfi.c:dot_cfi_escape',
    ]],
    ['SEH_HANDLER_DIRECTIVE', [
        'obj-coff-seh.c:obj_coff_seh_handler',
        'obj-coff-seh-aarch64.c:obj_coff_seh_handler',
    ]],
    ['ATTRIBUTE_DIRECTIVE', [
        'obj-elf-attr.c:obj_elf_gnu_attribute',
        'tc-aarch64.c:s_aarch64_aeabi_attribute',
        'tc-arm.c:s_arm_eabi_attribute',
    ]],
    ['ATTRIBUTE_SUBSECTION_DIRECTIVE', [
        'obj-elf-attr.c:obj_elf_gnu_subsection',
        'tc-aarch64.c:s_aarch64_aeabi_subsection',
    ]],
    ['REGISTER_ALIAS_WORD', [
        'tc-aarch64.c:s_req',
        'tc-arm.c:s_req',
    ]],
    ['NEON_ALIAS_WORD', [
        'tc-arm.c:s_dn',
        'tc-arm.c:s_qn',
    ]],
    ['ARCH_DIRECTIVE', [
        'tc-i386.c:set_cpu_arch',
    ]],
    ['INSN_DIRECTIVE', [
        'tc-i386.c:s_insn',
    ]],
    ['TITLE_DIRECTIVE', [
        'listing.c:listing_title',
    ]],
    ['RELOC_DIRECTIVE', [
        'read.c:s_reloc',
    ]],
    ['FUNC_DIRECTIVE', [
        'read.c:s_func(0)',
    ]],
    ['FLOAT_SPACE_DIRECTIVE', [
        'read.c:s_float_space',
    ]],
    ['IF_OPEN', [
        'cond.c:s_if',
    ]],
    ['IF_NAME_OPEN', [
        'cond.c:s_ifdef',
    ]],
    ['IF_TEXT_OPEN', [
        'cond.c:s_ifb',
    ]],
    ['IF_COMPARE_OPEN', [
        'cond.c:s_ifc',
    ]],
    ['IF_STRINGS_OPEN', [
        'cond.c:s_ifeqs',
    ]],
    ['ELSEIF', [
        'cond.c:s_elseif',
    ]],
    ['ELSE', [
        'cond.c:s_else',
    ]],
    ['CONDITIONAL_CLOSE', [
        'cond.c:s_endif',
    ]],
    ['MACRO_OPEN', [
        'read.c:s_macro',
    ]],
    ['MACRO_CLOSE', [
        'read.c:s_bad_end(0)',
    ]],
    ['REPEAT_CLOSE', [
        'read.c:s_bad_end(1)',
    ]],
    ['REPT_OPEN', [
        'read.c:s_rept',
    ]],
    ['IRP_OPEN', [
        'read.c:s_irp(0)',
    ]],
    ['IRPC_OPEN', [
        'read.c:s_irp(1)',
    ]],
    ['ALTMACRO', [
        'read.c:s_altmacro(1)',
    ]],
    ['NOALTMACRO', [
        'read.c:s_altmacro(0)',
    ]],
    ['ATT_SYNTAX', [
        'tc-i386.c:set_intel_syntax(0)',
    ]],
    ['INTEL_SYNTAX', [
        'tc-i386.c:set_intel_syntax(1)',
    ]],
    ['NAME_DIRECTIVE', [
        'tc-arm.c:s_ccs_def',
        'dw2gencfi.c:dot_cfi_label',
        'obj-coff.c:obj_coff_def',
        'obj-coff.c:obj_coff_tag',
        'obj-coff-seh.c:obj_coff_seh_proc',
        'obj-coff-seh-aarch64.c:obj_coff_seh_proc',
        'obj-elf.c:obj_elf_attach_to_group',
        'obj-macho.c:obj_mach_o_indirect_symbol',
        'tc-aarch64.c:s_unreq',
        'tc-aarch64.c:s_variant_pcs',
        'tc-arm.c:s_arm_unwind_personality',
        'tc-arm.c:s_unreq',
    ]],
    ['COMMON_DIRECTIVE', [
        'obj-coff.c:obj_coff_comm',
        'obj-elf.c:obj_elf_common',
        'obj-elf.c:obj_elf_lcomm',
        'obj-elf.c:obj_elf_tls_common',
        'obj-macho.c:obj_mach_o_comm',
        'read.c:s_comm',
        'read.c:s_lcomm',
        'read.c:s_mri_common',
        'tc-i386.c:handle_large_common',
        'tc-i386.c:pe_lcomm',
    ]],
    ['UNAVAILABLE', [
        'tc-arm.c:s_ccs_asmfunc',
        'tc-arm.c:s_ccs_endasmfunc',
        'tc-arm.c:s_ccs_ref',
    ]],
];

const CLANG_HANDLER_FORMS: [string, string[]][] = [
    ['NONE_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveCFIBKeyFrame',
        'AArch64AsmParser::parseDirectiveCFIMTETaggedFrame',
        'AArch64AsmParser::parseDirectiveCFINegateRAState',
        'AArch64AsmParser::parseDirectiveCFINegateRAStateWithPC',
        'AArch64AsmParser::parseDirectiveLtorg',
        'AArch64AsmParser::parseDirectiveSEHClearUnwoundToCall',
        'AArch64AsmParser::parseDirectiveSEHContext',
        'AArch64AsmParser::parseDirectiveSEHECContext',
        'AArch64AsmParser::parseDirectiveSEHEpilogEnd',
        'AArch64AsmParser::parseDirectiveSEHEpilogStart',
        'AArch64AsmParser::parseDirectiveSEHMachineFrame',
        'AArch64AsmParser::parseDirectiveSEHNop',
        'AArch64AsmParser::parseDirectiveSEHPACSignLR',
        'AArch64AsmParser::parseDirectiveSEHPrologEnd',
        'AArch64AsmParser::parseDirectiveSEHSaveNext',
        'AArch64AsmParser::parseDirectiveSEHSetFP',
        'AArch64AsmParser::parseDirectiveSEHTrapFrame',
        'ARMAsmParser::parseDirectiveAlign',
        'ARMAsmParser::parseDirectiveARM',
        'ARMAsmParser::parseDirectiveCantUnwind',
        'ARMAsmParser::parseDirectiveEven',
        'ARMAsmParser::parseDirectiveFnEnd',
        'ARMAsmParser::parseDirectiveFnStart',
        'ARMAsmParser::parseDirectiveHandlerData',
        'ARMAsmParser::parseDirectiveLtorg',
        'ARMAsmParser::parseDirectiveSEHEpilogEnd',
        'ARMAsmParser::parseDirectiveSEHNop',
        'ARMAsmParser::parseDirectiveSEHPrologEnd',
        'ARMAsmParser::parseDirectiveThumb',
        'AsmParser::parseDirectiveAddrsig',
        'AsmParser::parseDirectiveBundleUnlock',
        'AsmParser::parseDirectiveCFIEndProc',
        'AsmParser::parseDirectiveCFIRememberState',
        'AsmParser::parseDirectiveCFIRestoreState',
        'AsmParser::parseDirectiveCFISignalFrame',
        'AsmParser::parseDirectiveCFIWindowSave',
        'AsmParser::parseDirectiveCVFileChecksums',
        'AsmParser::parseDirectiveCVStringTable',
        'AsmParser::parseDirectiveExitMacro',
        'AsmParser::parseDirectiveMacrosOnOff',
        'COFFAsmParser::parseDirectiveEndef',
        'COFFAsmParser::parseDirectivePopSection',
        'COFFAsmParser::parseSectionDirectiveBSS',
        'COFFAsmParser::parseSectionDirectiveData',
        'COFFAsmParser::parseSectionDirectiveText',
        'COFFAsmParser::ParseSEHDirectiveBeginEpilog',
        'COFFAsmParser::ParseSEHDirectiveEndEpilog',
        'COFFAsmParser::parseSEHDirectiveEndFuncletOrFunc',
        'COFFAsmParser::parseSEHDirectiveEndProc',
        'COFFAsmParser::parseSEHDirectiveEndProlog',
        'COFFAsmParser::parseSEHDirectiveHandlerData',
        'COFFAsmParser::parseSEHDirectiveSplitChained',
        'COFFAsmParser::ParseSEHDirectiveUnwindV2Start',
        'DarwinAsmParser::parseDirectiveDataRegionEnd',
        'DarwinAsmParser::parseDirectivePopSection',
        'DarwinAsmParser::parseDirectivePrevious',
        'DarwinAsmParser::parseDirectiveSecureLogReset',
        'DarwinAsmParser::parseDirectiveSubsectionsViaSymbols',
        'DarwinAsmParser::parseSectionDirectiveBss',
        'DarwinAsmParser::parseSectionDirectiveConst',
        'DarwinAsmParser::parseSectionDirectiveConstData',
        'DarwinAsmParser::parseSectionDirectiveConstructor',
        'DarwinAsmParser::parseSectionDirectiveCString',
        'DarwinAsmParser::parseSectionDirectiveData',
        'DarwinAsmParser::parseSectionDirectiveDestructor',
        'DarwinAsmParser::parseSectionDirectiveDyld',
        'DarwinAsmParser::parseSectionDirectiveFVMLibInit0',
        'DarwinAsmParser::parseSectionDirectiveFVMLibInit1',
        'DarwinAsmParser::parseSectionDirectiveLazySymbolPointers',
        'DarwinAsmParser::parseSectionDirectiveLiteral16',
        'DarwinAsmParser::parseSectionDirectiveLiteral4',
        'DarwinAsmParser::parseSectionDirectiveLiteral8',
        'DarwinAsmParser::parseSectionDirectiveModInitFunc',
        'DarwinAsmParser::parseSectionDirectiveModTermFunc',
        'DarwinAsmParser::parseSectionDirectiveNonLazySymbolPointers',
        'DarwinAsmParser::parseSectionDirectiveObjCCatClsMeth',
        'DarwinAsmParser::parseSectionDirectiveObjCCategory',
        'DarwinAsmParser::parseSectionDirectiveObjCCatInstMeth',
        'DarwinAsmParser::parseSectionDirectiveObjCClassNames',
        'DarwinAsmParser::parseSectionDirectiveObjCClass',
        'DarwinAsmParser::parseSectionDirectiveObjCClassVars',
        'DarwinAsmParser::parseSectionDirectiveObjCClsMeth',
        'DarwinAsmParser::parseSectionDirectiveObjCClsRefs',
        'DarwinAsmParser::parseSectionDirectiveObjCInstanceVars',
        'DarwinAsmParser::parseSectionDirectiveObjCInstMeth',
        'DarwinAsmParser::parseSectionDirectiveObjCMessageRefs',
        'DarwinAsmParser::parseSectionDirectiveObjCMetaClass',
        'DarwinAsmParser::parseSectionDirectiveObjCMethVarNames',
        'DarwinAsmParser::parseSectionDirectiveObjCMethVarTypes',
        'DarwinAsmParser::parseSectionDirectiveObjCModuleInfo',
        'DarwinAsmParser::parseSectionDirectiveObjCProtocol',
        'DarwinAsmParser::parseSectionDirectiveObjCSelectorStrs',
        'DarwinAsmParser::parseSectionDirectiveObjCStringObject',
        'DarwinAsmParser::parseSectionDirectiveObjCSymbols',
        'DarwinAsmParser::parseSectionDirectivePICSymbolStub',
        'DarwinAsmParser::parseSectionDirectiveStaticConst',
        'DarwinAsmParser::parseSectionDirectiveStaticData',
        'DarwinAsmParser::parseSectionDirectiveSymbolStub',
        'DarwinAsmParser::parseSectionDirectiveTData',
        'DarwinAsmParser::parseSectionDirectiveText',
        'DarwinAsmParser::parseSectionDirectiveThreadInitFunc',
        'DarwinAsmParser::parseSectionDirectiveThreadLocalVariablePointers',
        'DarwinAsmParser::parseSectionDirectiveTLV',
        'ELFAsmParser::parseDirectivePopSection',
        'ELFAsmParser::parseDirectivePrevious',
        'LFIAsmParser::parseRewriteDisable',
        'LFIAsmParser::parseRewriteEnable',
        'X86AsmParser::ParseDirective(.code16)',
        'X86AsmParser::ParseDirective(.code16gcc)',
        'X86AsmParser::ParseDirective(.code32)',
        'X86AsmParser::ParseDirective(.code64)',
        'X86AsmParser::parseDirectiveEven',
        'X86AsmParser::parseDirectiveFPOEndProc',
        'X86AsmParser::parseDirectiveFPOEndPrologue',
    ]],
    ['END_DIRECTIVE', [
        'AsmParser::parseDirectiveEnd',
    ]],
    ['EXPRESSIONS_DIRECTIVE', [
        'AsmParser::parseDirectivePrefAlign',
        'AArch64AsmParser::parseDirectiveCFILLVMSetRAState',
        'AArch64AsmParser::parseDirectiveInst',
        'AArch64AsmParser::parseDirectiveSEHAddFP',
        'AArch64AsmParser::parseDirectiveSEHAllocStack',
        'AArch64AsmParser::parseDirectiveSEHAllocZ',
        'AArch64AsmParser::parseDirectiveSEHSaveFPLR',
        'AArch64AsmParser::parseDirectiveSEHSaveFPLRX',
        'AArch64AsmParser::parseDirectiveSEHSaveR19R20X',
        'ARMAsmParser::parseDirectiveCode',
        'ARMAsmParser::parseDirectiveInst',
        'ARMAsmParser::parseDirectivePersonalityIndex',
        'ARMAsmParser::parseDirectiveSEHAllocStack',
        'ARMAsmParser::parseDirectiveSEHCustom',
        'ARMAsmParser::parseDirectiveSEHSaveLR',
        'ARMAsmParser::parseDirectiveUnwindRaw',
        'ARMAsmParser::parseLiteralValues',
        'AsmParser::parseDirectiveBundleAlignMode',
        'AsmParser::parseDirectiveCFIAdjustCfaOffset',
        'AsmParser::parseDirectiveCFIDefCfaOffset',
        'AsmParser::parseDirectiveCFIEscape',
        'AsmParser::parseDirectiveCFIPersonalityOrLsda',
        'AsmParser::parseDirectiveDCB',
        'AsmParser::parseDirectiveDS',
        'AsmParser::parseDirectiveFill',
        'AsmParser::parseDirectiveLEB128',
        'AsmParser::parseDirectiveOctaValue',
        'AsmParser::parseDirectiveOrg',
        'AsmParser::parseDirectiveSpace',
        'AsmParser::parseDirectiveValue',
        'AsmParser::parseDirectiveZero',
        'COFFAsmParser::parseDirectiveRVA',
        'COFFAsmParser::parseDirectiveScl',
        'COFFAsmParser::parseDirectiveSecRel32',
        'COFFAsmParser::parseDirectiveType',
        'COFFAsmParser::parseSEHDirectiveAllocStack',
        'COFFAsmParser::ParseSEHDirectiveUnwindVersion',
        'X86AsmParser::parseDirectiveFPOStackAlign',
        'X86AsmParser::parseDirectiveFPOStackAlloc',
        'X86AsmParser::parseDirectiveNops',
    ]],
    ['OPTIONAL_EXPRESSIONS_DIRECTIVE', [
        'AsmParser::parseDirectiveAlign',
        'AsmParser::parseDirectiveLine',
        'ELFAsmParser::parseDirectiveSubsection',
        'ELFAsmParser::parseSectionDirectiveBSS',
        'ELFAsmParser::parseSectionDirectiveData',
        'ELFAsmParser::parseSectionDirectiveRoData',
        'ELFAsmParser::parseSectionDirectiveTBSS',
        'ELFAsmParser::parseSectionDirectiveTData',
        'ELFAsmParser::parseSectionDirectiveText',
    ]],
    ['FLOATS_DIRECTIVE', [
        'AsmParser::parseDirectiveRealValue',
    ]],
    ['NAMES_DIRECTIVE', [
        'AsmParser::parseDirectiveCFISections',
        'AsmParser::parseDirectiveLTODiscard',
        'AsmParser::parseDirectiveSymbolAttribute',
        'COFFAsmParser::parseDirectiveSymbolAttribute',
        'ELFAsmParser::parseDirectiveSymbolAttribute',
        'ELFAsmParser::parseDirectiveWeakref',
    ]],
    ['OPTIONAL_NAME_DIRECTIVE', [
        'ARMAsmParser::parseDirectiveThumbFunc',
    ]],
    ['NAME_EXPRESSIONS_DIRECTIVE', [
        'ARMAsmParser::parseDirectiveThumbSet',
        'AsmParser::parseDirectiveComm',
        'AsmParser::parseDirectiveSet',
        'COFFAsmParser::parseDirectiveCGProfile',
        'DarwinAsmParser::parseDirectiveCGProfile',
        'DarwinAsmParser::parseDirectiveDesc',
        'DarwinAsmParser::parseDirectiveLsym',
        'DarwinAsmParser::parseDirectiveTBSS',
        'ELFAsmParser::parseDirectiveCGProfile',
        'ELFAsmParser::parseDirectiveSize',
    ]],
    ['STRINGS_DIRECTIVE', [
        'AsmParser::parseDirectiveAscii',
        'AsmParser::parseDirectiveBase64',
        'DarwinAsmParser::parseDirectiveLinkerOption',
    ]],
    ['STRING_DIRECTIVE', [
        'AsmParser::parseDirectiveCVString',
        'AsmParser::parseDirectiveInclude',
        'AsmParser::parseDirectivePrint',
        'DarwinAsmParser::parseDirectiveDumpOrLoad',
        'ELFAsmParser::parseDirectiveIdent',
        'ELFAsmParser::parseDirectiveVersion',
    ]],
    ['OPTIONAL_STRING_DIRECTIVE', [
        'AsmParser::parseDirectiveError',
        'AsmParser::parseDirectiveWarning',
    ]],
    ['STRING_EXPRESSIONS_DIRECTIVE', [
        'AsmParser::parseDirectiveIncbin',
    ]],
    ['TEXT_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveArch',
        'AArch64AsmParser::parseDirectiveArchExtension',
        'AArch64AsmParser::parseDirectiveCPU',
        'ARMAsmParser::parseDirectiveArch',
        'ARMAsmParser::parseDirectiveArchExtension',
        'ARMAsmParser::parseDirectiveCPU',
        'ARMAsmParser::parseDirectiveFPU',
        'AsmParser::parseDirectiveAbort',
        'AsmParser::parseStatement(DK_EXTERN)',
        'DarwinAsmParser::parseDirectiveSecureLogUnique',
        'DarwinAsmParser::parseSectionDirectiveIdent',
        'X86AsmParser::parseDirectiveArch',
    ]],
    ['WORD_DIRECTIVE', [
        'ARMAsmParser::parseDirectiveSEHEpilogStart',
        'ARMAsmParser::parseDirectiveSyntax',
        'AsmParser::parseDirectiveBundleLock',
        'AsmParser::parseDirectiveCFIStartProc',
        'COFFAsmParser::parseDirectiveLinkOnce',
        'DarwinAsmParser::parseDirectiveDataRegion',
        'X86AsmParser::parseDirectiveSEHPushFrame',
    ]],
    ['WORDS_DIRECTIVE', [
        'AsmParser::parseDirectiveCVDefRange',
        'AsmParser::parseDirectiveCVFile',
        'AsmParser::parseDirectiveCVFileChecksumOffset',
        'AsmParser::parseDirectiveCVFuncId',
        'AsmParser::parseDirectiveCVInlineLinetable',
        'AsmParser::parseDirectiveCVInlineSiteId',
        'AsmParser::parseDirectiveCVLinetable',
        'AsmParser::parseDirectiveCVLoc',
        'AsmParser::parseDirectiveFile',
        'AsmParser::parseDirectiveLoc',
        'AsmParser::parseDirectivePseudoProbe',
        'X86AsmParser::parseDirectiveFPOProc',
    ]],
    ['SECTION_DIRECTIVE', [
        'COFFAsmParser::parseDirectivePushSection',
        'COFFAsmParser::parseDirectiveSection',
        'DarwinAsmParser::parseDirectivePushSection',
        'DarwinAsmParser::parseDirectiveSection',
        'DarwinAsmParser::parseDirectiveZerofill',
        'ELFAsmParser::parseDirectivePushSection',
        'ELFAsmParser::parseDirectiveSection',
    ]],
    ['TYPE_DIRECTIVE', [
        'ELFAsmParser::parseDirectiveType',
    ]],
    ['SYMVER_DIRECTIVE', [
        'ELFAsmParser::parseDirectiveSymver',
    ]],
    ['REGISTERS_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveSEHSaveAnyReg',
        'AArch64AsmParser::parseDirectiveSEHSaveFReg',
        'AArch64AsmParser::parseDirectiveSEHSaveFRegP',
        'AArch64AsmParser::parseDirectiveSEHSaveFRegPX',
        'AArch64AsmParser::parseDirectiveSEHSaveFRegX',
        'AArch64AsmParser::parseDirectiveSEHSaveLRPair',
        'AArch64AsmParser::parseDirectiveSEHSavePReg',
        'AArch64AsmParser::parseDirectiveSEHSaveReg',
        'AArch64AsmParser::parseDirectiveSEHSaveRegP',
        'AArch64AsmParser::parseDirectiveSEHSaveRegPX',
        'AArch64AsmParser::parseDirectiveSEHSaveRegX',
        'AArch64AsmParser::parseDirectiveSEHSaveZReg',
        'ARMAsmParser::parseDirectiveMovSP',
        'ARMAsmParser::parseDirectivePad',
        'ARMAsmParser::parseDirectiveRegSave',
        'ARMAsmParser::parseDirectiveSEHSaveFRegs',
        'ARMAsmParser::parseDirectiveSEHSaveRegs',
        'ARMAsmParser::parseDirectiveSEHSaveSP',
        'ARMAsmParser::parseDirectiveSetFP',
        'AsmParser::parseDirectiveCFIDefCfa',
        'AsmParser::parseDirectiveCFIDefCfaRegister',
        'AsmParser::parseDirectiveCFILLVMDefAspaceCfa',
        'AsmParser::parseDirectiveCFILLVMRegisterPair',
        'AsmParser::parseDirectiveCFILLVMVectorOffset',
        'AsmParser::parseDirectiveCFILLVMVectorRegisterMask',
        'AsmParser::parseDirectiveCFILLVMVectorRegisters',
        'AsmParser::parseDirectiveCFIOffset',
        'AsmParser::parseDirectiveCFIRegister',
        'AsmParser::parseDirectiveCFIRelOffset',
        'AsmParser::parseDirectiveCFIRestore',
        'AsmParser::parseDirectiveCFIReturnColumn',
        'AsmParser::parseDirectiveCFISameValue',
        'AsmParser::parseDirectiveCFIUndefined',
        'AsmParser::parseDirectiveCFIValOffset',
        'X86AsmParser::parseDirectiveFPOPushReg',
        'X86AsmParser::parseDirectiveFPOSetFrame',
        'X86AsmParser::parseDirectiveSEHPush2Regs',
        'X86AsmParser::parseDirectiveSEHPushReg',
        'X86AsmParser::parseDirectiveSEHSaveReg',
        'X86AsmParser::parseDirectiveSEHSaveXMM',
        'X86AsmParser::parseDirectiveSEHSetFrame',
    ]],
    ['SEH_HANDLER_DIRECTIVE', [
        'COFFAsmParser::parseSEHDirectiveHandler',
    ]],
    ['ATTRIBUTE_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveAeabiAArch64Attr',
        'ARMAsmParser::parseDirectiveEabiAttr',
    ]],
    ['ATTRIBUTE_SUBSECTION_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveAeabiSubSectionHeader',
    ]],
    ['REGISTER_ALIAS_WORD', [
        'AArch64AsmParser::parseDirectiveReq',
        'ARMAsmParser::parseDirectiveReq',
    ]],
    ['RELOC_DIRECTIVE', [
        'AsmParser::parseDirectiveReloc',
    ]],
    ['FLOAT_SPACE_DIRECTIVE', [
        'AsmParser::parseDirectiveRealDCB',
    ]],
    ['LINKER_HINT_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveLOH',
    ]],
    ['VERSION_DIRECTIVE', [
        'DarwinAsmParser::parseBuildVersion',
        'DarwinAsmParser::parseIOSVersionMin',
        'DarwinAsmParser::parseMacOSXVersionMin',
        'DarwinAsmParser::parseTvOSVersionMin',
        'DarwinAsmParser::parseWatchOSVersionMin',
    ]],
    ['IF_OPEN', [
        'AsmParser::parseDirectiveIf',
    ]],
    ['IF_NAME_OPEN', [
        'AsmParser::parseDirectiveIfdef',
    ]],
    ['IF_TEXT_OPEN', [
        'AsmParser::parseDirectiveIfb',
    ]],
    ['IF_COMPARE_OPEN', [
        'AsmParser::parseDirectiveIfc',
    ]],
    ['IF_STRINGS_OPEN', [
        'AsmParser::parseDirectiveIfeqs',
    ]],
    ['ELSEIF', [
        'AsmParser::parseDirectiveElseIf',
    ]],
    ['ELSE', [
        'AsmParser::parseDirectiveElse',
    ]],
    ['CONDITIONAL_CLOSE', [
        'AsmParser::parseDirectiveEndIf',
    ]],
    ['MACRO_OPEN', [
        'AsmParser::parseDirectiveMacro',
    ]],
    ['MACRO_CLOSE', [
        'AsmParser::parseDirectiveEndMacro',
    ]],
    ['REPEAT_CLOSE', [
        'AsmParser::parseDirectiveEndr',
    ]],
    ['REPT_OPEN', [
        'AsmParser::parseDirectiveRept',
    ]],
    ['IRP_OPEN', [
        'AsmParser::parseDirectiveIrp',
    ]],
    ['IRPC_OPEN', [
        'AsmParser::parseDirectiveIrpc',
    ]],
    ['ALTMACRO', [
        'AsmParser::parseDirectiveAltmacro(DK_ALTMACRO)',
    ]],
    ['NOALTMACRO', [
        'AsmParser::parseDirectiveAltmacro(DK_NOALTMACRO)',
    ]],
    ['ATT_SYNTAX', [
        'X86AsmParser::ParseDirective(.att_syntax)',
    ]],
    ['INTEL_SYNTAX', [
        'X86AsmParser::ParseDirective(.intel_syntax)',
    ]],
    ['NAME_DIRECTIVE', [
        'AArch64AsmParser::parseDirectiveTLSDescCall',
        'AArch64AsmParser::parseDirectiveUnreq',
        'AArch64AsmParser::parseDirectiveVariantPCS',
        'ARMAsmParser::parseDirectiveObjectArch',
        'ARMAsmParser::parseDirectivePersonality',
        'ARMAsmParser::parseDirectiveTLSDescSeq',
        'ARMAsmParser::parseDirectiveUnreq',
        'AsmParser::parseDirectiveAddrsigSym',
        'AsmParser::parseDirectiveCFILabel',
        'AsmParser::parseDirectiveCVFPOData',
        'AsmParser::parseDirectiveLocLabel',
        'AsmParser::parseDirectivePurgeMacro',
        'COFFAsmParser::parseDirectiveDef',
        'COFFAsmParser::parseDirectiveSafeSEH',
        'COFFAsmParser::parseDirectiveSecIdx',
        'COFFAsmParser::parseDirectiveSecNum',
        'COFFAsmParser::parseDirectiveSecOffset',
        'COFFAsmParser::parseDirectiveSymIdx',
        'COFFAsmParser::parseSEHDirectiveStartProc',
        'DarwinAsmParser::parseDirectiveAltEntry',
        'DarwinAsmParser::parseDirectiveIndirectSymbol',
        'DarwinAsmParser::parseTargetTripleDirective',
    ]],
];

const STRUCTURAL_FORMS = new Set([
    'IF_OPEN',
    'IF_NAME_OPEN',
    'IF_TEXT_OPEN',
    'IF_COMPARE_OPEN',
    'IF_STRINGS_OPEN',
    'ELSEIF',
    'ELSE',
    'CONDITIONAL_CLOSE',
    'MACRO_OPEN',
    'MACRO_CLOSE',
    'REPEAT_CLOSE',
    'REPT_OPEN',
    'IRP_OPEN',
    'IRPC_OPEN',
    'ALTMACRO',
    'NOALTMACRO',
    'ATT_SYNTAX',
    'INTEL_SYNTAX',
    'REGISTER_ALIAS_WORD',
    'NEON_ALIAS_WORD',
]);

const PLAIN_FORMS = [
    'NONE_DIRECTIVE',
    'REST_DIRECTIVE',
    'END_DIRECTIVE',
    'EXPRESSIONS_DIRECTIVE',
    'OPTIONAL_EXPRESSIONS_DIRECTIVE',
    'FLOATS_DIRECTIVE',
    'NAMES_DIRECTIVE',
    'NAME_EXPRESSIONS_DIRECTIVE',
    'STRINGS_DIRECTIVE',
    'STRING_DIRECTIVE',
    'OPTIONAL_STRING_DIRECTIVE',
    'STRING_EXPRESSIONS_DIRECTIVE',
    'TEXT_DIRECTIVE',
    'WORD_DIRECTIVE',
    'WORDS_DIRECTIVE',
    'SECTION_DIRECTIVE',
    'TYPE_DIRECTIVE',
    'SYMVER_DIRECTIVE',
    'REGISTERS_DIRECTIVE',
    'CFI_ESCAPE_DIRECTIVE',
    'SEH_HANDLER_DIRECTIVE',
    'ATTRIBUTE_DIRECTIVE',
    'ATTRIBUTE_SUBSECTION_DIRECTIVE',
    'ARCH_DIRECTIVE',
    'INSN_DIRECTIVE',
    'TITLE_DIRECTIVE',
    'RELOC_DIRECTIVE',
    'FUNC_DIRECTIVE',
    'FLOAT_SPACE_DIRECTIVE',
    'OPTIONAL_NAME_DIRECTIVE',
    'LINKER_HINT_DIRECTIVE',
    'VERSION_DIRECTIVE',
    'NAME_DIRECTIVE',
    'COMMON_DIRECTIVE',
];

const COVERS = new Map<string, string[]>([
    ['TEXT_DIRECTIVE', PLAIN_FORMS.filter((form) => form !== 'TEXT_DIRECTIVE')],
    ['REST_DIRECTIVE', ['NONE_DIRECTIVE']],
    ['OPTIONAL_EXPRESSIONS_DIRECTIVE', ['NONE_DIRECTIVE', 'EXPRESSIONS_DIRECTIVE']],
    ['EXPRESSIONS_DIRECTIVE', ['NAMES_DIRECTIVE', 'NAME_EXPRESSIONS_DIRECTIVE']],
    ['NAMES_DIRECTIVE', ['NAME_DIRECTIVE']],
    ['OPTIONAL_NAME_DIRECTIVE', ['NONE_DIRECTIVE', 'NAME_DIRECTIVE']],
    ['COMMON_DIRECTIVE', ['NAME_EXPRESSIONS_DIRECTIVE']],
    ['OPTIONAL_STRING_DIRECTIVE', ['NONE_DIRECTIVE', 'STRING_DIRECTIVE']],
    ['STRINGS_DIRECTIVE', ['STRING_DIRECTIVE']],
    ['WORDS_DIRECTIVE', ['STRING_DIRECTIVE']],
    ['WORD_DIRECTIVE', ['NONE_DIRECTIVE']],
    ['TYPE_DIRECTIVE', ['EXPRESSIONS_DIRECTIVE']],
    ['CFI_ESCAPE_DIRECTIVE', ['EXPRESSIONS_DIRECTIVE']],
]);

const ROLE_FLAGS = new Map<string, string[]>([
    ['REGISTER_ALIAS_WORD', ['WORD_NAMES_ASSIGNMENT']],
    ['NEON_ALIAS_WORD', ['WORD_NAMES_ASSIGNMENT']],
]);

function handlerForms(table: [string, string[]][]): Map<string, Set<string>> {
    const forms = new Map<string, Set<string>>();
    for (const [form, handlers] of table) {
        for (const handler of handlers) {
            forms.set(handler, new Set([...(forms.get(handler) ?? []), form]));
        }
    }
    return forms;
}

const HANDLER_FORMS = new Map<string, Map<string, Set<string>>>([
    ['binutils:', handlerForms(GNU_HANDLER_FORMS)],
    ['llvm:handler:', handlerForms(CLANG_HANDLER_FORMS)],
]);

function coveredBy(form: string): Set<string> {
    const covered = new Set([form]);
    for (const reached of covered) {
        for (const next of COVERS.get(reached) ?? []) {
            covered.add(next);
        }
    }
    return covered;
}

function formKey(word: string, tag: string): [string, string, Set<string>] {
    for (const [prefix, forms] of HANDLER_FORMS) {
        if (tag.startsWith(prefix)) {
            const handler = tag.slice(prefix.length);
            for (const key of [handler, handler.replace(/\(.*\)$/, '')]) {
                const found = forms.get(key);
                if (found !== undefined) {
                    return [prefix, key, found];
                }
            }
            throw new Error(`${word}: the handler ${handler} has no form`);
        }
    }
    throw new Error(`${word}: ${tag} names no directive handler`);
}

const UNAVAILABLE = 'UNAVAILABLE';

function tagForms(word: string, tag: string): string[] {
    return [...formKey(word, tag)[2]].filter((form) => form !== UNAVAILABLE);
}

export function usedHandlerForms(names: Keywords): string[] {
    return names.entries().flatMap(([word, tags]) =>
        tags.map((tag) => {
            const [prefix, key] = formKey(word, tag);
            return `${prefix}${key}`;
        })
    );
}

export function unusedHandlerForms(used: Set<string>): string[] {
    return [...HANDLER_FORMS].flatMap(([prefix, forms]) =>
        [...forms.keys()].map((key) => `${prefix}${key}`).filter((key) => !used.has(key))
    );
}

export function joinedForm(word: string, forms: Set<string>): string {
    const all = [...STRUCTURAL_FORMS, ...PLAIN_FORMS];
    const candidates = all.filter((candidate) =>
        [...forms].every((form) => coveredBy(candidate).has(form))
    );
    const least = candidates.filter((candidate) =>
        candidates.every((other) => coveredBy(other).has(candidate))
    );
    if (least.length !== 1) {
        throw new Error(`${word}: no one form takes ${[...forms].sort().join(', ')}`);
    }
    return least[0];
}

const NASM_CONDITION_TAILS = new Map<string, 'expression' | 'raw' | 'macro'>([
    ['', 'expression'],
    ['ctx', 'expression'],
    ['def', 'expression'],
    ['defalias', 'expression'],
    ['env', 'expression'],
    ['file', 'expression'],
    ['usable', 'expression'],
    ['using', 'expression'],
    ['difi', 'raw'],
    ['directive', 'raw'],
    ['empty', 'raw'],
    ['id', 'raw'],
    ['idn', 'raw'],
    ['idni', 'raw'],
    ['num', 'raw'],
    ['str', 'raw'],
    ['token', 'raw'],
    ['macro', 'macro'],
]);

const NASM_CONDITION_SHAPES: Record<string, Record<'expression' | 'raw' | 'macro', string>> = {
    if: { expression: 'IF_OPEN', raw: 'IF_RAW_OPEN', macro: 'IF_MACRO_OPEN' },
    elif: { expression: 'ELSEIF', raw: 'ELSEIF_RAW', macro: 'ELSEIF_MACRO' },
};

const NASM_PREPROCESSOR_SHAPES = new Map<string, string>([
    ['%else', 'ELSE'],
    ['%endif', 'CONDITIONAL_CLOSE'],
    ['%macro', 'MACRO_OPEN'],
    ['%rmacro', 'MACRO_OPEN'],
    ['%endmacro', 'MACRO_CLOSE'],
    ['%endm', 'MACRO_CLOSE'],
    ['%rep', 'REPT_OPEN'],
    ['%endrep', 'REPEAT_CLOSE'],
    ['%assign', 'PREPROC_ASSIGN'],
    ['%define', 'PREPROC_DEFINE'],
    ['%xdefine', 'PREPROC_DEFINE'],
    ['%include', 'PREPROC_INCLUDE'],
    ['%depend', 'PREPROC_INCLUDE'],
    ['%require', 'PREPROC_INCLUDE'],
    ['%line', 'PREPROC_LINE'],
    ['%unmacro', 'PREPROC_MACRO'],
    ...['%defalias', '%defstr', '%deftok', '%pathsearch', '%strcat', '%strlen', '%substr'].map(
        (word): [string, string] => [word, 'PREPROC_SET'],
    ),
]);

const NASM_WORD_SHAPES = new Map<string, string>([
    ['section', 'SECTION_DIRECTIVE'],
    ['segment', 'SECTION_DIRECTIVE'],
    ['extern', 'DECLARATION_DIRECTIVE'],
    ['global', 'DECLARATION_DIRECTIVE'],
    ['required', 'DECLARATION_DIRECTIVE'],
    ['static', 'DECLARATION_DIRECTIVE'],
    ['common', 'COMMON_DIRECTIVE'],
    ['align', 'ALIGN_DIRECTIVE'],
    ['alignb', 'ALIGN_DIRECTIVE'],
    ['use16', 'USE_DIRECTIVE'],
    ['use32', 'USE_DIRECTIVE'],
    ['use64', 'USE_DIRECTIVE'],
    ['struc', 'STRUC_OPEN'],
    ['endstruc', 'STRUC_CLOSE'],
    ['istruc', 'ISTRUC_OPEN'],
    ['iend', 'ISTRUC_CLOSE'],
    ['at', 'AT_WORD'],
    ...['debug', 'dollarhex', 'list', 'map', 'warning'].map((word): [string, string] => [
        word,
        'BRACKET_DIRECTIVE',
    ]),
]);

const NASM_LABELLED_WORDS = new Set(['struc', 'endstruc', 'istruc', 'iend', 'at']);

const NASM_WORD_OVERRIDES = new Map<string, { shape: string; flags: string[] }>([
    ['equ', { shape: 'EQU', flags: ['WORD_NAMES_ASSIGNMENT'] }],
]);

function shapedTable(
    names: Keywords,
    shape: (word: string, tags: string[]) => [string, string[]],
): Shaped {
    const keywords = new Keywords();
    const roles = new Map<string, string>();
    for (const [word, tags] of names.entries()) {
        const [role, flags] = shape(word, tags);
        keywords.add(word, ...flags);
        roles.set(word, role);
    }
    return { keywords, role: (word) => roles.get(word) ?? GENERIC_DIRECTIVE };
}

export function gnuDirectives(names: Keywords): Shaped {
    const available = new Keywords();
    for (const [word, tags] of names.entries()) {
        if (tags.length === 0) {
            throw new Error(`${word} has no handler`);
        }
        if (tags.some((tag) => tagForms(word, tag).length > 0)) {
            available.add(word, ...tags);
        }
    }
    return shapedTable(available, (word, tags) => {
        const form = joinedForm(word, new Set(tags.flatMap((tag) => tagForms(word, tag))));
        return [form, ROLE_FLAGS.get(form) ?? []];
    });
}

function nasmPreprocessorShape(word: string, structure: PreprocessorStructure): string {
    const condition = structure.conditions.get(word);
    if (condition !== undefined) {
        const kind = NASM_CONDITION_TAILS.get(condition.tail);
        const stem = NASM_CONDITION_SHAPES[condition.stem];
        if (kind === undefined || stem === undefined) {
            throw new Error(
                `${word}: the condition %${condition.stem}*${condition.tail} has no shape`,
            );
        }
        return stem[kind];
    }
    return NASM_PREPROCESSOR_SHAPES.get(structure.casePairs.get(word) ?? word) ?? PREPROC_DIRECTIVE;
}

const REGISTER_RESTRICTION_TAGS = new Map<string, string>([
    ['binutils:RegFlat', 'REGISTER_INTEL'],
    ['binutils:psr_field', 'REGISTER_LOWER_SUFFIX'],
]);

const REGISTER_SUFFIX_TAGS = new Map<string, string>([
    ['binutils:REG_TYPE_V', 'REGISTER_ARRANGED'],
    ['llvm:RegKind::NeonVector', 'REGISTER_ARRANGED'],
    ...['Z', 'P', 'PN', 'ZA'].map((type): [string, string] => [
        `binutils:REG_TYPE_${type}`,
        'REGISTER_ELEMENT',
    ]),
    ...['SVEDataVector', 'SVEPredicateVector', 'SVEPredicateAsCounter', 'Matrix'].map((
        kind,
    ): [string, string] => [`llvm:RegKind::${kind}`, 'REGISTER_ELEMENT']),
    ['binutils:arm_typed_reg_parse', 'REGISTER_TYPED'],
    ['binutils:apsr_bits', 'REGISTER_APSR_BITS'],
    ['binutils:apsr_flags', 'REGISTER_APSR_FLAGS'],
]);

const REGISTER_CLASS_TAGS = new Map<string, string>([
    ['binutils:RegMask', 'REGISTER_MASK'],
    ['llvm:VK1', 'REGISTER_MASK'],
    ['nasm:TFLAG_BRC_OPT', 'REGISTER_MASK'],
]);

function mapped(tags: string[], table: Map<string, string>): Set<string> {
    return new Set(tags.map((tag) => table.get(tag)).filter((flag) => flag !== undefined));
}

function narrowed(known: Set<string> | undefined, next: Set<string>): Set<string> {
    return known === undefined ? next : new Set([...known].filter((flag) => next.has(flag)));
}

function caseFlags(tags: string[]): Set<string> {
    return new Set(
        tags.map((tag) => /^\w+:no-(lower|upper|mixed)-case$/.exec(tag))
            .filter((match) => match !== null)
            .map((match) => `CASE_NO_${match[1].toUpperCase()}`),
    );
}

export interface PrefixSource {
    plain?: Keywords;
    braced?: Keywords;
    intel?: Keywords;
}

export function prefixes(sources: PrefixSource[]): Keywords {
    const allowed = new Map<string, Set<string>>();
    const intelOnly = new Map<string, boolean>();
    for (const { plain, braced, intel } of sources) {
        for (const [word] of plain?.entries() ?? []) {
            allowed.set(word, new Set([...(allowed.get(word) ?? []), 'PREFIX_PLAIN']));
            intelOnly.set(word, (intelOnly.get(word) ?? true) && (intel?.has(word) ?? false));
        }
        for (const [word] of braced?.entries() ?? []) {
            allowed.set(word, new Set([...(allowed.get(word) ?? []), 'PREFIX_BRACED']));
        }
    }
    const keywords = new Keywords();
    for (const [word, flags] of allowed) {
        keywords.add(word, ...flags, ...(intelOnly.get(word) === true ? ['PREFIX_INTEL'] : []));
    }
    return keywords;
}

export function registers(sources: Keywords[]): Shaped {
    const indexes = new Map<string, number>();
    const restrictions = new Map<string, Set<string>>();
    const suffixes = new Map<string, Set<string>>();
    for (const source of sources) {
        for (const [word, tags] of source.entries()) {
            const count = Math.max(
                0,
                ...tags.map((tag) => /^index:(\d+)$/.exec(tag)).filter((match) => match !== null)
                    .map((match) => Number(match[1])),
            );
            indexes.set(word, Math.max(indexes.get(word) ?? 0, count));
            restrictions.set(
                word,
                narrowed(restrictions.get(word), mapped(tags, REGISTER_RESTRICTION_TAGS)),
            );
            const suffix = word.includes('.') ? [] : mapped(tags, REGISTER_SUFFIX_TAGS);
            suffixes.set(
                word,
                new Set([
                    ...(suffixes.get(word) ?? []),
                    ...suffix,
                    ...mapped(tags, REGISTER_CLASS_TAGS),
                ]),
            );
        }
    }
    const keywords = new Keywords();
    for (const [word, flags] of restrictions) {
        keywords.add(word, ...flags, ...(suffixes.get(word) ?? []));
    }
    return { keywords, role: (word) => String(indexes.get(word) ?? 0) };
}

const BINUTILS_OPERATOR_ROLES = new Map<string, string>([
    ['O_bit_and', 'INTEL_BITWISE_WORD'],
    ['O_bit_inclusive_or', 'INTEL_BITWISE_WORD'],
    ['O_bit_exclusive_or', 'INTEL_BITWISE_WORD'],
    ...['O_eq', 'O_ne', 'O_lt', 'O_le', 'O_gt', 'O_ge'].map((code): [string, string] => [
        code,
        'INTEL_COMPARISON_WORD',
    ]),
    ['O_modulus', 'INTEL_MULTIPLICATIVE_WORD'],
    ['O_left_shift', 'INTEL_MULTIPLICATIVE_WORD'],
    ['O_right_shift', 'INTEL_MULTIPLICATIVE_WORD'],
    ['O_bit_not', 'INTEL_UNARY_WORD'],
    ['O_offset', 'INTEL_UNARY_WORD'],
    ['O_short', 'INTEL_UNARY_WORD'],
]);

const LLVM_OPERATOR_ROLES = new Map<string, string>([
    ['onNot', 'INTEL_UNARY_WORD'],
    ['onOffset', 'INTEL_UNARY_WORD'],
    ['onImagerel', 'INTEL_UNARY_WORD'],
    ['onOr', 'INTEL_BITWISE_WORD'],
    ['onXor', 'INTEL_BITWISE_WORD'],
    ['onAnd', 'INTEL_BITWISE_WORD'],
    ['onLShift', 'INTEL_MULTIPLICATIVE_WORD'],
    ['onRShift', 'INTEL_MULTIPLICATIVE_WORD'],
    ['onMod', 'INTEL_MULTIPLICATIVE_WORD'],
]);

const INTEL_WORD_ROLES = new Map<string, string>([
    ['binutils:type', 'INTEL_TYPE_WORD'],
    ['binutils:ptr', 'INTEL_PTR_WORD'],
    ['llvm:size', 'INTEL_TYPE_WORD'],
    ['llvm:ptr', 'INTEL_PTR_WORD'],
]);

const INTEL_WORD_RESTRICTION_TAGS = new Map<string, string>([
    ['llvm:ptr-follows', 'WORD_PTR_FOLLOWS'],
]);

function intelRole(word: string, tag: string): string | undefined {
    const binutils = /^binutils:operator:(\w+):(\d)$/.exec(tag);
    if (binutils !== null) {
        const role = BINUTILS_OPERATOR_ROLES.get(binutils[1]);
        if (role === undefined || (role === 'INTEL_UNARY_WORD') !== (binutils[2] === '1')) {
            throw new Error(
                `${word}: the binutils operator ${binutils[1]}/${binutils[2]} has no role`,
            );
        }
        return role;
    }
    const llvm = /^llvm:operator:(\w+)$/.exec(tag);
    if (llvm !== null) {
        const role = LLVM_OPERATOR_ROLES.get(llvm[1]);
        if (role === undefined) {
            throw new Error(`${word}: the LLVM operator handler ${llvm[1]} has no role`);
        }
        return role;
    }
    return INTEL_WORD_ROLES.get(tag);
}

function singleRoles(
    sources: Keywords[],
    role: (word: string, tag: string) => string | undefined,
    restrictionTags: Map<string, string>,
): Shaped {
    const roles = new Map<string, string>();
    const restrictions = new Map<string, Set<string>>();
    for (const source of sources) {
        for (const [word, tags] of source.entries()) {
            const found = new Set(
                tags.map((tag) => role(word, tag)).filter((name) => name !== undefined),
            );
            const known = roles.get(word);
            if (known !== undefined) {
                found.add(known);
            }
            if (found.size !== 1) {
                throw new Error(`${word} has the roles ${[...found].join(', ') || 'none'}`);
            }
            roles.set(word, [...found][0]);
            restrictions.set(
                word,
                narrowed(
                    restrictions.get(word),
                    new Set([...mapped(tags, restrictionTags), ...caseFlags(tags)]),
                ),
            );
        }
    }
    const keywords = new Keywords();
    for (const [word, flags] of restrictions) {
        keywords.add(word, ...flags);
    }
    return { keywords, role: (word) => roles.get(word) ?? '' };
}

export function intelWords(sources: Keywords[]): Shaped {
    return singleRoles(sources, intelRole, INTEL_WORD_RESTRICTION_TAGS);
}

const SYNTAX_WORD_ROLES = new Map<string, string>([
    ['binutils:naked:1', 'SYNTAX_PREFIX'],
    ['binutils:naked:-1', 'SYNTAX_NOPREFIX'],
    ['llvm:syntax:att', 'SYNTAX_PREFIX'],
    ['llvm:syntax:intel', 'SYNTAX_NOPREFIX'],
]);

export function syntaxWords(sources: Keywords[]): Shaped {
    return singleRoles(sources, (_word, tag) => SYNTAX_WORD_ROLES.get(tag), new Map());
}

const NASM_TOKEN_ROLES = new Map<string, string>([
    ['TOKEN_SIZE', 'INTEL_TYPE_WORD'],
    ['TOKEN_SEG', 'INTEL_UNARY_WORD'],
    ['TOKEN_STRFUNC', 'INTEL_UNARY_WORD'],
    ['TOKEN_IFUNC', 'INTEL_UNARY_WORD'],
    ['TOKEN_WRT', 'WRT_WORD'],
    ['TOKEN_FLOAT', 'FLOAT_SPECIAL'],
    ['TOKEN_FLOATIZE', 'FLOAT_OPERATOR_WORD'],
    ['TOKEN_MASM_PTR', 'MEMORY_OPEN_WORD'],
    ['TOKEN_MASM_FLAT', 'REGISTER'],
]);

const NASM_SPECIAL_ROLES = new Map<string, string>([
    ['S_ABS', 'ABSOLUTE_WORD'],
    ['S_REL', 'ADDRESS_WORD'],
    ['S_NOSPLIT', 'ADDRESS_WORD'],
    ['S_FAR', 'INTEL_TYPE_WORD'],
    ['S_NEAR', 'INTEL_TYPE_WORD'],
    ['S_SHORT', 'INTEL_TYPE_WORD'],
    ['S_STRICT', 'STRICT_WORD'],
    ['S_TO', 'TO_WORD'],
]);

const NASM_SYMBOL_FLAGS = new Map<string, string | undefined>([
    ['nasm:flag:TFLAG_DUP', 'DUP_WORD'],
    ['nasm:flag:TFLAG_WARN', undefined],
]);

export function nasmOperandWords(words: Keywords): Shaped {
    const keywords = new Keywords();
    const roles = new Map<string, string>();
    for (const [word, tags] of words.entries()) {
        const type = tags.find((tag) => tag.startsWith('nasm:token:'))?.slice('nasm:token:'.length);
        const value = tags.find((tag) => tag.startsWith('nasm:value:'))?.slice(
            'nasm:value:'.length,
        );
        if (type === 'TOKEN_ID') {
            const flags = tags.filter((tag) => tag.startsWith('nasm:flag:'));
            if (flags.length !== 1 || !NASM_SYMBOL_FLAGS.has(flags[0])) {
                throw new Error(
                    `${word}: the symbol token flags ${flags.join(', ')} have no shape`,
                );
            }
            const role = NASM_SYMBOL_FLAGS.get(flags[0]);
            if (role !== undefined) {
                keywords.add(word);
                roles.set(word, role);
            }
            continue;
        }
        const role = type === 'TOKEN_SPECIAL'
            ? NASM_SPECIAL_ROLES.get(value ?? '')
            : NASM_TOKEN_ROLES.get(type ?? '');
        if (role === undefined) {
            throw new Error(`${word}: the nasm token ${type} ${value} has no shape`);
        }
        keywords.add(word, 'WORD_RESERVED');
        roles.set(word, role);
    }
    return { keywords, role: (word) => roles.get(word) ?? '' };
}

const DECORATOR_TAGS = new Map<string, string>([
    ['llvm:dashed', 'DECORATOR_DASHED'],
    ['binutils:flags', 'DECORATOR_FLAGS'],
    ['llvm:flags', 'DECORATOR_FLAGS'],
    ['nasm:flags', 'DECORATOR_FLAGS'],
]);

function flaggedNames(sources: Keywords[], allowanceTags: Map<string, string>): Keywords {
    const allowances = new Map<string, Set<string>>();
    const restrictions = new Map<string, Set<string>>();
    for (const source of sources) {
        for (const [word, tags] of source.entries()) {
            allowances.set(
                word,
                new Set([...(allowances.get(word) ?? []), ...mapped(tags, allowanceTags)]),
            );
            restrictions.set(word, narrowed(restrictions.get(word), caseFlags(tags)));
        }
    }
    const keywords = new Keywords();
    for (const [word, flags] of restrictions) {
        keywords.add(word, ...(allowances.get(word) ?? []), ...flags);
    }
    return keywords;
}

export function decorators(sources: Keywords[]): Keywords {
    return flaggedNames(sources, DECORATOR_TAGS);
}

export function caseNames(sources: Keywords[]): Keywords {
    return flaggedNames(sources, new Map());
}

export function shiftWords(sources: Keywords[]): Shaped {
    const roles = new Map<string, string>();
    for (const source of sources) {
        for (const [word, tags] of source.entries()) {
            const extend = tags.some((tag) => /^\w+:extend$/.test(tag));
            if (!extend && !tags.some((tag) => /^\w+:shift$/.test(tag))) {
                throw new Error(`the shift word ${word} is neither a shift nor an extend`);
            }
            roles.set(
                word,
                extend || roles.get(word) === 'EXTEND_WORD' ? 'EXTEND_WORD' : 'SHIFT_WORD',
            );
        }
    }
    return { keywords: caseNames(sources), role: (word) => roles.get(word) ?? '' };
}

const CPP_SHAPES = new Map<string, string>([
    ['HandleIfDirective', 'PREPROC_CONDITION'],
    ['HandleElifFamilyDirective:elif', 'PREPROC_CONDITION'],
    ['HandleDefineDirective', 'PREPROC_DEFINE'],
    ...[
        'HandleIncludeDirective',
        'HandleIncludeNextDirective',
        'HandleImportDirective',
        'HandleEmbedDirective',
    ].map((handler): [string, string] => [handler, 'PREPROC_INCLUDE']),
    ...[
        'HandleIfdefDirective',
        'HandleElifFamilyDirective:elifdef',
        'HandleElifFamilyDirective:elifndef',
        'HandleElseDirective',
        'HandleEndifDirective',
        'HandleUndefDirective',
        'HandleLineDirective',
        'HandleUserDiagnosticDirective',
        'HandlePragmaDirective',
        'HandleIdentSCCSDirective',
        'HandleMacroPublicDirective',
        'HandleMacroPrivateDirective',
        'none:assert',
        'none:unassert',
    ].map((handler): [string, string] => [handler, PREPROC_DIRECTIVE]),
]);

export function cppDirectives(names: Keywords): Shaped {
    return shapedTable(names, (word, tags) => {
        const handler = tags.find((tag) => tag.startsWith('llvm:handler:'))?.slice(
            'llvm:handler:'.length,
        );
        const shape = CPP_SHAPES.get(`${handler}:${word}`) ?? CPP_SHAPES.get(handler ?? '');
        if (shape === undefined) {
            throw new Error(`#${word}: the handler ${handler} has no shape`);
        }
        return [shape, []];
    });
}

export function nasmDirectives(names: Keywords, structure: PreprocessorStructure): Shaped {
    return shapedTable(names, (word, tags) => {
        if (word.startsWith('%')) {
            return [nasmPreprocessorShape(word, structure), []];
        }
        const override = NASM_WORD_OVERRIDES.get(word);
        if (override !== undefined) {
            return [override.shape, override.flags];
        }
        const flags = new Set<string>();
        let shape = NASM_WORD_SHAPES.get(word) ?? GENERIC_DIRECTIVE;
        if (tags.includes('nasm:section:pseudo_ops')) {
            shape = 'DATA_DIRECTIVE';
            flags.add('WORD_NAMES_LABEL');
        }
        if (tags.includes('nasm:token:TOKEN_TIMES')) {
            shape = 'TIMES';
            flags.add('WORD_RESERVED').add('WORD_NAMES_LABEL');
        }
        if (NASM_LABELLED_WORDS.has(word)) {
            flags.add('WORD_NAMES_LABEL');
        }
        if (
            (tags.includes('nasm:standard-macro') || tags.includes('yasm:standard-macro')) &&
            !tags.some((tag) => /^\w+:no-parameters$/.test(tag))
        ) {
            flags.add('WORD_RESERVED');
        }
        return [shape, [...flags]];
    });
}
